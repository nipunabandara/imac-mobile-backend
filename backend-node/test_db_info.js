const fs = require('fs');
const path = require('path');
const http = require('http');

function check() {
  http.get('http://localhost:5000/api/test-db', (res) => {
    let data = '';
    res.on('data', (chunk) => { data += chunk; });
    res.on('end', () => {
      fs.writeFileSync(
        path.join(__dirname, 'server_check.json'),
        JSON.stringify({
          statusCode: res.statusCode,
          headers: res.headers,
          body: JSON.parse(data)
        }, null, 2)
      );
    });
  }).on('error', (err) => {
    fs.writeFileSync(
      path.join(__dirname, 'server_check.json'),
      JSON.stringify({ error: err.message, stack: err.stack }, null, 2)
    );
  });
}

check();
