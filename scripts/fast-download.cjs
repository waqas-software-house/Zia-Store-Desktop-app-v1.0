const fs = require('fs');
const path = require('path');
const https = require('https');
const extractZip = require('extract-zip');

const version = '33.4.11';
const platform = 'win32';
const arch = 'x64';
const zipName = `electron-v${version}-${platform}-${arch}.zip`;
const electronDir = path.join(__dirname, '..', 'node_modules', 'electron');
const distDir = path.join(electronDir, 'dist');
const zipPath = path.join(__dirname, '..', zipName);
const url = `https://cdn.npmmirror.com/binaries/electron/v${version}/${zipName}`;

const CONCURRENCY = 16;
const TOTAL_SIZE = 115028145; // 109.7 MB

function downloadRange(url, start, end, fd, onProgress) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0',
        'Range': `bytes=${start}-${end}`
      }
    }, (res) => {
      if (res.statusCode !== 206 && res.statusCode !== 200) {
        return reject(new Error(`Range request failed: ${res.statusCode}`));
      }
      let currentOffset = start;
      res.on('data', (chunk) => {
        fs.writeSync(fd, chunk, 0, chunk.length, currentOffset);
        currentOffset += chunk.length;
        onProgress(chunk.length);
      });
      res.on('end', () => {
        resolve();
      });
      res.on('error', (err) => {
        reject(err);
      });
    });
    req.on('error', (err) => reject(err));
  });
}

async function main() {
  console.log('--- Fast Multi-Threaded Electron Installer ---');
  if (fs.existsSync(path.join(distDir, 'electron.exe'))) {
    console.log('electron.exe already exists! Skipping download.');
    return;
  }

  // Pre-allocate file
  console.log(`Pre-allocating ${zipName} (${(TOTAL_SIZE / 1024 / 1024).toFixed(2)} MB)...`);
  const fd = fs.openSync(zipPath, 'w');
  fs.ftruncateSync(fd, TOTAL_SIZE);

  const chunkSize = Math.ceil(TOTAL_SIZE / CONCURRENCY);
  const tasks = [];
  let totalDownloaded = 0;
  let lastLog = Date.now();

  const onProgress = (bytes) => {
    totalDownloaded += bytes;
    if (Date.now() - lastLog > 3000) {
      lastLog = Date.now();
      const mb = (totalDownloaded / 1024 / 1024).toFixed(1);
      const pct = ((totalDownloaded / TOTAL_SIZE) * 100).toFixed(1);
      console.log(`Progress: ${mb} MB / ${(TOTAL_SIZE / 1024 / 1024).toFixed(1)} MB (${pct}%)`);
    }
  };

  console.log(`Starting ${CONCURRENCY} parallel download streams...`);
  const startTime = Date.now();

  for (let i = 0; i < CONCURRENCY; i++) {
    const start = i * chunkSize;
    const end = Math.min((i + 1) * chunkSize - 1, TOTAL_SIZE - 1);
    tasks.push(downloadRange(url, start, end, fd, onProgress));
  }

  await Promise.all(tasks);
  fs.closeSync(fd);

  const durationSec = ((Date.now() - startTime) / 1000).toFixed(1);
  const speed = (TOTAL_SIZE / 1024 / 1024 / durationSec).toFixed(2);
  console.log(`Download finished in ${durationSec}s (${speed} MB/s)`);

  console.log(`Extracting zip to ${distDir}...`);
  if (!fs.existsSync(distDir)) {
    fs.mkdirSync(distDir, { recursive: true });
  }
  await extractZip(zipPath, { dir: distDir });

  // Move electron.d.ts if present
  const dtsSrc = path.join(distDir, 'electron.d.ts');
  if (fs.existsSync(dtsSrc)) {
    fs.renameSync(dtsSrc, path.join(electronDir, 'electron.d.ts'));
  }

  // Write path.txt
  fs.writeFileSync(path.join(electronDir, 'path.txt'), 'electron.exe');

  console.log('Verifying installation...');
  const exePath = path.join(distDir, 'electron.exe');
  if (fs.existsSync(exePath)) {
    console.log('SUCCESS: electron.exe installed successfully at', exePath);
    // Cleanup zip to save disk space
    try {
      fs.unlinkSync(zipPath);
      console.log('Cleaned up zip archive.');
    } catch (_) {}
  } else {
    throw new Error('electron.exe not found after extraction!');
  }
}

main().catch((err) => {
  console.error('Fatal error during setup:', err);
  process.exit(1);
});
