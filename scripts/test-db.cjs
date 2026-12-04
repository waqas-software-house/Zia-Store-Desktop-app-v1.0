try {
  const Database = require('better-sqlite3');
  const db = new Database(':memory:');
  db.exec('CREATE TABLE test (id INTEGER PRIMARY KEY, name TEXT)');
  db.prepare('INSERT INTO test (name) VALUES (?)').run('Desktop POS');
  const row = db.prepare('SELECT * FROM test WHERE id = 1').get();
  console.log('better-sqlite3 SUCCESS:', row);
} catch (err) {
  console.error('better-sqlite3 ERROR:', err);
}
