// scripts/run-benchmark.cjs - Run seed stress benchmark inside Electron Node environment
const { spawn } = require('child_process');
const electron = require('electron');
const path = require('path');

const scriptPath = path.resolve(__dirname, 'seed-stress-benchmark.cjs');
const child = spawn(electron, [scriptPath], {
  stdio: 'inherit',
  env: {
    ...process.env,
    ELECTRON_RUN_AS_NODE: '1'
  }
});

child.on('exit', (code) => {
  process.exit(code || 0);
});
