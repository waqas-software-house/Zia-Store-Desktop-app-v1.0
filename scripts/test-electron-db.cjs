console.log('Testing better-sqlite3 inside Electron...');
try {
  const Database = require('better-sqlite3');
  console.log('Database loaded successfully:', typeof Database);
  const db = new Database(':memory:');
  console.log('in-memory db created!');
  db.exec('CREATE TABLE test (id INT)');
  console.log('exec table created!');
} catch (err) {
  console.error('FAILED TO LOAD IN ELECTRON:', err.message, err.stack);
}
