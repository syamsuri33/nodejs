const mysql = require('mysql2');

const connection = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: 'toor',
  database: 'laraveltes'
});

connection.connect((err) => {
  if (err) {
    console.error('Gagal konek ke MySQL:', err);
  } else {
    console.log('Berhasil konek ke database laraveltes');
  }
});

module.exports = connection;