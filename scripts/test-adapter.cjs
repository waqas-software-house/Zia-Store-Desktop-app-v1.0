const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

class SqlJsDatabaseAdapter {
  constructor(sqlInstance, dbPath) {
    this.dbPath = dbPath;
    if (dbPath && fs.existsSync(dbPath)) {
      const buffer = fs.readFileSync(dbPath);
      this.rawDb = new sqlInstance.Database(buffer);
    } else {
      this.rawDb = new sqlInstance.Database();
    }
  }

  save() {
    if (this.dbPath) {
      const data = this.rawDb.export();
      fs.writeFileSync(this.dbPath, Buffer.from(data));
    }
  }

  exec(sql) {
    this.rawDb.run(sql);
    this.save();
  }

  pragma(p) {
    try {
      this.rawDb.run(`PRAGMA ${p};`);
    } catch (_) {}
  }

  prepare(sql) {
    const self = this;
    return {
      all(...params) {
        const stmt = self.rawDb.prepare(sql);
        if (params.length > 0) stmt.bind(params);
        const rows = [];
        while (stmt.step()) {
          rows.push(stmt.getAsObject());
        }
        stmt.free();
        return rows;
      },
      get(...params) {
        const stmt = self.rawDb.prepare(sql);
        if (params.length > 0) stmt.bind(params);
        let row = null;
        if (stmt.step()) {
          row = stmt.getAsObject();
        }
        stmt.free();
        return row;
      },
      run(...params) {
        self.rawDb.run(sql, params);
        self.save();
        const lastRow = self.rawDb.exec('SELECT last_insert_rowid() as id;');
        const lastId = lastRow.length > 0 && lastRow[0].values.length > 0 ? lastRow[0].values[0][0] : 0;
        return { lastInsertRowid: lastId, changes: 1 };
      }
    };
  }

  transaction(fn) {
    return (...args) => {
      this.rawDb.run('BEGIN TRANSACTION;');
      try {
        const res = fn(...args);
        this.rawDb.run('COMMIT;');
        this.save();
        return res;
      } catch (err) {
        this.rawDb.run('ROLLBACK;');
        throw err;
      }
    };
  }
}

async function test() {
  const SQL = await initSqlJs();
  const testDbFile = path.join(__dirname, 'test.sqlite');
  if (fs.existsSync(testDbFile)) fs.unlinkSync(testDbFile);
  
  const db = new SqlJsDatabaseAdapter(SQL, testDbFile);
  db.exec('CREATE TABLE users (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT);');
  
  const stmt = db.prepare('INSERT INTO users (name) VALUES (?);');
  const res1 = stmt.run('Cashier 1');
  console.log('Insert 1:', res1);
  const res2 = stmt.run('Cashier 2');
  console.log('Insert 2:', res2);

  const rows = db.prepare('SELECT * FROM users').all();
  console.log('All rows:', rows);
  
  const single = db.prepare('SELECT * FROM users WHERE id = ?').get(2);
  console.log('Get id 2:', single);

  // Check file was saved to disk
  console.log('Saved to disk? File size:', fs.statSync(testDbFile).size, 'bytes');
  fs.unlinkSync(testDbFile);
  console.log('ADAPTER TEST SUCCESSFUL!');
  process.exit(0);
}

test().catch(console.error);
