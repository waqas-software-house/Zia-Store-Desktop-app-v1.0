const initSqlJs = require('sql.js');
const path = require('path');
const fs = require('fs');

async function test() {
  console.log('Testing sql.js inside Electron...');
  const wasmBinary = fs.readFileSync(path.join(__dirname, '../node_modules/sql.js/dist/sql-wasm.wasm'));
  const SQL = await initSqlJs({
    wasmBinary
  });
  const db = new SQL.Database();
  db.run("CREATE TABLE test (id INT, name TEXT);");
  db.run("INSERT INTO test VALUES (1, 'POS inside Electron');");
  const res = db.exec("SELECT * FROM test;");
  console.log('ELECTRON SQL.JS SUCCESS:', JSON.stringify(res));
  fs.writeFileSync('electron-sql-ok.txt', 'OK');
}

test().catch(err => {
  console.error('Electron sql.js error:', err);
});
