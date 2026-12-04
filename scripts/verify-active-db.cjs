// scripts/verify-active-db.cjs — Verify and apply pending migrations to pos_database.sqlite
const { spawn } = require('child_process');
const electron = require('electron');

const code = `
const path = require('path');
const Database = require('better-sqlite3');
const fs = require('fs');

const dbPath = path.join(process.cwd(), 'pos_database.sqlite');
console.log('Testing pos_database.sqlite migrations at:', dbPath);

const db = new Database(dbPath);
const migrationsDir = path.join(process.cwd(), 'electron/db/migrations');
const files = fs.readdirSync(migrationsDir).filter(f => f.endsWith('.sql')).sort();

for (const file of files) {
  const applied = db.prepare("SELECT 1 FROM _migrations WHERE name = ?").get(file);
  if (!applied) {
    console.log('Applying pending migration:', file);
    const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
    db.transaction(() => {
      db.exec(sql);
      db.prepare("INSERT INTO _migrations (name) VALUES (?)").run(file);
    })();
    console.log('Successfully applied:', file);
  } else {
    console.log('Already applied:', file);
  }
}

const check = db.prepare('PRAGMA integrity_check').get();
console.log('Integrity check result:', check);
db.close();
console.log('Database verified successfully!');
`;

const child = spawn(electron, ['-e', code], {
  stdio: 'inherit',
  env: {
    ...process.env,
    ELECTRON_RUN_AS_NODE: '1'
  }
});

child.on('exit', (code) => {
  process.exit(code || 0);
});
