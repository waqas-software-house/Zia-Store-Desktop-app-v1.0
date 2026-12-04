const https = require('https');

function testSpeed(name, url) {
  return new Promise((resolve) => {
    const start = Date.now();
    let bytes = 0;
    const req = (currUrl) => {
      https.get(currUrl, { headers: { 'User-Agent': 'Mozilla/5.0' } }, (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          return req(res.headers.location);
        }
        res.on('data', (chunk) => {
          bytes += chunk.length;
          if (Date.now() - start > 4000) {
            res.destroy();
            const elapsed = (Date.now() - start) / 1000;
            const speedKB = (bytes / 1024 / elapsed).toFixed(1);
            console.log(`${name}: ${speedKB} KB/s (${(bytes / 1024 / 1024).toFixed(2)} MB in ${elapsed.toFixed(1)}s)`);
            resolve();
          }
        });
      }).on('error', (err) => {
        console.log(`${name} error:`, err.message);
        resolve();
      });
    };
    req(url);
  });
}

async function main() {
  await testSpeed('GitHub', 'https://github.com/electron/electron/releases/download/v33.4.11/electron-v33.4.11-win32-x64.zip');
}
main();
