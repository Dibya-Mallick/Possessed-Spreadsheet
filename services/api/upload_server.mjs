import http from 'node:http';
import fs from 'node:fs/promises';
import { storeWorkbook } from './upload_service.mjs';

const host = process.env.API_HOST || '127.0.0.1';
const port = Number(process.env.API_PORT || 8000);
const maxBytes = Number(process.env.MAX_UPLOAD_BYTES || 10 * 1024 * 1024);

function response(res, status, body) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'GET' && req.url === '/health') return response(res, 200, { service: 'api', status: 'ok' });
  if (req.method !== 'POST' || req.url !== '/api/workbooks') return response(res, 404, { error: 'not_found' });
  if (!String(req.headers['content-type'] || '').startsWith('application/octet-stream')) {
    return response(res, 415, { error: 'unsupported_media_type', detail: 'Send the workbook as application/octet-stream with an x-workbook-name header.' });
  }
  const chunks = [];
  let size = 0;
  try {
    for await (const chunk of req) {
      size += chunk.length;
      if (size > maxBytes) return response(res, 413, { error: 'file_too_large' });
      chunks.push(chunk);
    }
    const filename = req.headers['x-workbook-name'] || 'upload.xlsx';
    const result = await storeWorkbook({ filename, buffer: Buffer.concat(chunks), storageRoot: process.env.UPLOAD_DIR });
    return response(res, 201, { id: result.id, filename: result.filename, checksum: result.checksum, size: result.size });
  } catch (error) {
    if (error.code === 'INVALID_WORKBOOK') return response(res, 400, { error: error.code, details: error.details });
    console.error(error);
    return response(res, 500, { error: 'upload_failed' });
  }
});

server.listen(port, host, () => console.log(`Upload API running at http://${host}:${port}`));

const shutdown = async () => { server.close(); await fs.mkdir(process.env.UPLOAD_DIR || 'storage/uploads', { recursive: true }); };
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
