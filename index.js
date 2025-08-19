const express = require('express');
const app = express();
const connection = require('./db');
const crypto = require('crypto');

// Middleware untuk parsing JSON
app.use(express.json());

// Route sederhana
app.get('/', (req, res) => {
  res.send('Hello from Node.js backend!');
});

// Start server
app.listen(3000, () => {
  console.log('Server running on http://localhost:3000');
});

function authMiddleware(req, res, next) {
  const token = req.query.token;

  if (!token) {
    return res.status(401).json({ success: false, message: 'Token tidak ditemukan' });
  }

  connection.query(
    'SELECT * FROM users WHERE remember_token = ?',
    [token],
    (err, results) => {
      if (err) {
        return res.status(500).json({ success: false, message: 'Database error', error: err });
      }

      if (results.length === 0) {
        return res.status(403).json({ success: false, message: 'Token tidak valid' });
      }

      req.user = results[0]; // simpan user info di request
      next();
    }
  );
}

//login
app.post('/login', (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ success: false, message: 'Email dan password wajib diisi' });
  }

  const query = 'SELECT * FROM users WHERE email = ?';
  connection.query(query, [email], (err, results) => {
    if (err) return res.status(500).json({ success: false, message: 'Database error', error: err });

    if (results.length === 0) {
      return res.status(401).json({ success: false, message: 'Email tidak ditemukan' });
    }

    const user = results[0];

    if (user.password !== password) {
      return res.status(403).json({ success: false, message: 'Password salah' });
    }

    const token = crypto.randomBytes(32).toString('hex');

    const updateQuery = 'UPDATE users SET remember_token = ? WHERE id = ?';
    connection.query(updateQuery, [token, user.id], (err) => {
      if (err) return res.status(500).json({ success: false, message: 'Gagal menyimpan token', error: err });

      res.json({
        success: true,
        message: 'Login berhasil',
        token: token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email
        }
      });
    });
  });
});

app.post('/data', (req, res) => {
  const { name } = req.body;
  res.send(`Halo, ${name}!`);
});

app.use((req, res, next) => {
  console.log(`${req.method} ${req.url}`);
  next();
});

app.get('/users', authMiddleware, (req, res) => {
  const { name = '', limit = 10, offset = 0 } = req.query;

  const query = `
    SELECT *
    FROM users 
    WHERE name LIKE ? 
    LIMIT ? OFFSET ?
  `;

  connection.query(query, [`%${name}%`, parseInt(limit), parseInt(offset)], (err, results) => {
    if (err) {
      return res.status(500).json({ success: false, message: 'Gagal mengambil data', error: err });
    } else {

      res.json({
        success: true,
        count: results.length,
        data: results
      });
    }
  });
});