const { spawn } = require('child_process');
const fs = require('fs');

console.log('Testing spawning Node from Electron...');
const child = spawn('node', ['scripts/test-db.cjs'], { stdio: ['pipe', 'pipe', 'pipe'] });

let output = '';
child.stdout.on('data', (d) => {
  output += d.toString();
});

child.on('close', (code) => {
  const result = `Worker closed with code: ${code}\nWorker output: ${output.trim()}\n`;
  console.log(result);
  fs.writeFileSync('worker-result.txt', result);
  process.exit(0);
});
