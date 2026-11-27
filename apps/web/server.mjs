import { createServer } from 'node:http';

const host = process.env.WEB_HOST || '127.0.0.1';
const port = Number(process.env.WEB_PORT || 3000);

const server = createServer((request, response) => {
  if (request.url === '/health') {
    response.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
    response.end(JSON.stringify({ service: 'web', status: 'ok' }));
    return;
  }

  response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
  response.end(`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Possessed Spreadsheet</title></head>
<body><main><h1>Possessed Spreadsheet</h1><p>Local project scaffold is running.</p></main></body></html>`);
});

server.listen(port, host, () => {
  console.log(`Web scaffold running at http://${host}:${port}`);
});
