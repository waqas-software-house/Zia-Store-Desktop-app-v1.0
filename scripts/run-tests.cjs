// scripts/run-tests.cjs - Run vitest inside Electron's Node environment for native module ABI compatibility
const { spawn } = require('child_process');
const electron = require('electron');
const path = require('path');

const vitestPath = path.resolve(__dirname, '../node_modules/vitest/vitest.mjs');
const child = spawn(electron, [vitestPath, 'run', ...process.argv.slice(2)], {
  stdio: 'inherit',
  env: {
    ...process.env,
    ELECTRON_RUN_AS_NODE: '1'
  }
});

child.on('exit', (code) => {
  process.exit(code || 0);
});
