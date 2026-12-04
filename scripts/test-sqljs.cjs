const initSqlJs = require('sql.js');

async function test() {
  console.log('Testing sql.js in Electron...');
  const SQL = await initSqlJs();
  const db = new SQL.Database();
  db.run("CREATE TABLE test (id INT, name TEXT);");
  db.run("INSERT INTO test VALUES (1, 'Desktop POS');");
  const res = db.exec("SELECT * FROM test;");
  console.log('sql.js SUCCESS:', JSON.stringify(res));
  process.exit(0);
}

test().catch(err => {
  console.error('sql.js error:', err);
  process.exit(1);
});
