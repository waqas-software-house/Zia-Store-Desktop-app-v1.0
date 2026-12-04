const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

async function main() {
  const SQL = await initSqlJs();
  const dbFile = path.join(__dirname, '../pos_database.sqlite');
  if (fs.existsSync(dbFile)) {
    const buffer = fs.readFileSync(dbFile);
    const db = new SQL.Database(buffer);
    const tables = db.exec("SELECT name FROM sqlite_master WHERE type='table';");
    console.log('Tables in pos_database.sqlite:', JSON.stringify(tables.length ? tables[0].values.flat() : []));
    if (tables.length && tables[0].values.flat().includes('_migrations')) {
      const migs = db.exec("SELECT * FROM _migrations;");
      console.log('Migrations recorded:', JSON.stringify(migs));
    }
  } else {
    console.log('pos_database.sqlite does not exist');
  }
}

main();
