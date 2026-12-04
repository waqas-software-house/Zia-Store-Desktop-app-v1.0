const https = require('https');

const url = 'https://cdn.npmmirror.com/binaries/electron/v33.4.11/electron-v33.4.11-win32-x64.zip';

const req = https.request(url, {
  method: 'GET',
  headers: {
    'User-Agent': 'Mozilla/5.0',
    'Range': 'bytes=0-1024'
  }
}, (res) => {
  console.log('Status code:', res.statusCode);
  console.log('Accept-Ranges:', res.headers['accept-ranges']);
  console.log('Content-Range:', res.headers['content-range']);
  console.log('Content-Length:', res.headers['content-length']);
  res.destroy();
});
req.on('error', (e) => console.error(e));
req.end();
