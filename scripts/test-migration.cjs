const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

async function main() {
  const SQL = await initSqlJs();
  const db = new SQL.Database();
  const sql = fs.readFileSync(path.join(__dirname, '../electron/db/migrations/001_init.sql'), 'utf8');
  try {
    console.log('Executing 001_init.sql with BEGIN TRANSACTION...');
    db.run('BEGIN TRANSACTION;');
    db.exec(sql);
    db.run('COMMIT;');
    console.log('001_init.sql executed successfully inside transaction!');
    const tables = db.exec("SELECT name FROM sqlite_master WHERE type='table';");
    console.log('Created tables:', JSON.stringify(tables[0].values.flat()));
  } catch (err) {
    console.error('Error executing 001_init.sql:', err);
  }
}

main();
