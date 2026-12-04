const fs = require('fs');
const path = require('path');
const https = require('https');
const { extract } = require('extract-zip') || {};

const version = '33.4.11';
const platform = 'win32';
const arch = 'x64';
const zipName = `electron-v${version}-${platform}-${arch}.zip`;
const electronDir = path.join(__dirname, '..', 'node_modules', 'electron');
const distDir = path.join(electronDir, 'dist');
const zipPath = path.join(__dirname, '..', zipName);

console.log('Target zip:', zipName);
console.log('Electron dir:', electronDir);

// Mirror options
const urls = [
  `https://npmmirror.com/mirrors/electron/v${version}/${zipName}`,
  `https://github.com/electron/electron/releases/download/v${version}/${zipName}`
];

function download(url, dest) {
  return new Promise((resolve, reject) => {
    console.log(`Starting download from ${url}...`);
    const file = fs.createWriteStream(dest);
    
    const request = (targetUrl) => {
      https.get(targetUrl, { headers: { 'User-Agent': 'Mozilla/5.0' } }, (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          console.log(`Redirecting to ${res.headers.location}`);
          return request(res.headers.location);
        }
        if (res.statusCode !== 200) {
          file.close();
          fs.unlink(dest, () => {});
          return reject(new Error(`Failed with status: ${res.statusCode}`));
        }
        
        const total = parseInt(res.headers['content-length'] || '0', 10);
        let downloaded = 0;
        let lastReport = Date.now();
        
        res.on('data', (chunk) => {
          downloaded += chunk.length;
          file.write(chunk);
          if (Date.now() - lastReport > 2000) {
            lastReport = Date.now();
            const pct = total ? ((downloaded / total) * 100).toFixed(1) : '?';
            console.log(`Downloaded ${(downloaded / 1024 / 1024).toFixed(1)} MB (${pct}%)`);
          }
        });
        
        res.on('end', () => {
          file.end();
          console.log(`Download complete: ${(downloaded / 1024 / 1024).toFixed(1)} MB`);
          resolve();
        });
      }).on('error', (err) => {
        file.close();
        fs.unlink(dest, () => {});
        reject(err);
      });
    };
    
    request(url);
  });
}

async function run() {
  if (fs.existsSync(path.join(distDir, 'electron.exe'))) {
    console.log('electron.exe already exists!');
    return;
  }
  
  if (!fs.existsSync(zipPath) || fs.statSync(zipPath).size < 50 * 1024 * 1024) {
    let downloaded = false;
    for (const url of urls) {
      try {
        console.log(`Attempting download from ${url}...`);
        await download(url, zipPath);
        downloaded = true;
        break;
      } catch (err) {
        console.error(`Failed from ${url}:`, err.message);
      }
    }
    if (!downloaded) {
      console.error('All download attempts failed.');
      process.exit(1);
    }
  } else {
    console.log(`Found existing zip of size: ${(fs.statSync(zipPath).size / 1024 / 1024).toFixed(1)} MB`);
  }

  console.log('Extracting to', distDir);
  const extractZip = require('extract-zip');
  await extractZip(zipPath, { dir: distDir });
  
  // write path.txt
  fs.writeFileSync(path.join(electronDir, 'path.txt'), 'electron.exe');
  console.log('Electron successfully installed!');
}

run().catch((err) => {
  console.error('Error during electron setup:', err);
  process.exit(1);
});
