// API layer: serves the UI and passes requests to the COBOL program.
// It does no pricing, stock or total calculations.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const PORT = process.env.PORT || 3000;
const PROGRAM = path.join(__dirname, 'bin', 'shop');
const SEED = path.join(__dirname, 'data', 'catalog.seed.dat');
const CATALOG = process.env.CATALOG_FILE || path.join(__dirname, 'data', 'catalog.dat');
const ORDERS = process.env.ORDERS_FILE || path.join(path.dirname(CATALOG), 'orders.dat');
const PUBLIC = path.join(__dirname, 'public');
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' };

// Working copy of the stock, so the committed seed file never changes
if (!fs.existsSync(CATALOG)) fs.copyFileSync(SEED, CATALOG);

// Synchronous on purpose: one COBOL run at a time, so two orders
// cannot both take the last item
function runCobol(action, items = [], extra = []) {
  const input = [action, ...items.map((i) => `${i.code}|${i.qty}`), ...extra, 'END'].join('\n') + '\n';
  const output = execFileSync(PROGRAM, {
    input,
    encoding: 'utf8',
    timeout: 5000,
    env: { TZ: 'Asia/Manila', ...process.env, CATALOG_FILE: CATALOG, ORDERS_FILE: ORDERS },
  });
  return parse(output);
}

function parse(output) {
  const result = { products: [], lines: [], errors: [], orders: [], ok: false };
  let items = [];
  for (const row of output.split('\n')) {
    const [type, ...f] = row.trimEnd().split('|');
    if (type === 'PRODUCT') result.products.push({ code: f[0], name: f[1], category: f[2], price: f[3], stock: Number(f[4]) });
    else if (type === 'LINE') result.lines.push({ code: f[0], name: f[1], qty: Number(f[2]), price: f[3], total: f[4] });
    else if (type === 'ERR') result.errors.push({ code: f[0], message: f[1] });
    else if (type === 'DISCOUNT') Object.assign(result, { discountPercent: Number(f[0]), discount: f[1] });
    else if (['SUBTOTAL', 'VAT', 'SHIPPING', 'TOTAL'].includes(type)) result[type.toLowerCase()] = f[0];
    else if (type === 'ITEM') items.push({ name: f[1], qty: Number(f[2]), total: f[3] });
    else if (type === 'PAST') {
      result.orders.push({ number: Number(f[0]), date: f[1], total: f[2], reference: f[3] || '', items });
      items = [];
    } else if (['COUNT', 'UNITS', 'SPENT'].includes(type)) result[type.toLowerCase()] = f[0];
    else if (type === 'RECEIPT') result.receipt = { number: Number(f[0]), date: f[1], reference: f[2] };
    else if (type === 'STATUS') result.ok = f[0] === 'OK';
  }
  return result;
}

// Only protects the line-based protocol. Business validation is COBOL's job.
// Printable characters only, so a value cannot add protocol lines
const unsafe = (v) => v.length > 30 || /[|]|[^\x20-\x7e]/.test(v);

function cleanItems(body) {
  if (!body || !Array.isArray(body.items) || body.items.length > 50) return null;
  const items = [];
  for (const item of body.items) {
    const code = String(item?.code ?? '');
    const qty = String(item?.qty ?? '');
    if ([code, qty].some((v) => v.length > 20 || /[|\x00-\x1f\x7f]|[^\x20-\x7e]/.test(v))) return null;
    items.push({ code, qty });
  }
  return items;
}

function sendJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
}

function readJson(req) {
  return new Promise((resolve) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > 10000) req.destroy();
    });
    req.on('end', () => {
      try { resolve(JSON.parse(body)); } catch { resolve(null); }
    });
  });
}

const server = http.createServer(async (req, res) => {
  const url = req.url.split('?')[0];
  try {
    if (req.method === 'GET' && url === '/api/products') {
      const r = runCobol('LIST');
      return sendJson(res, r.ok ? 200 : 500, r.ok ? { products: r.products } : { errors: r.errors });
    }
    if (req.method === 'GET' && url === '/api/orders') {
      const r = runCobol('HISTORY');
      if (!r.ok) return sendJson(res, 500, { errors: r.errors });
      return sendJson(res, 200, { orders: r.orders, count: Number(r.count), units: Number(r.units), spent: r.spent });
    }
    if (req.method === 'POST' && (url === '/api/quote' || url === '/api/orders')) {
      const body = await readJson(req);
      const items = cleanItems(body);
      const reference = String(body?.reference ?? '');
      if (!items || unsafe(reference)) return sendJson(res, 400, { errors: [{ code: 'BAD_REQUEST', message: 'Invalid request' }] });
      const { products, orders, ok, ...summary } = url === '/api/orders'
        ? runCobol('ORDER', items, [`PAY|${reference}`])
        : runCobol('QUOTE', items);
      return sendJson(res, ok ? 200 : 422, ok ? summary : { errors: summary.errors });
    }
    // Demo helper: put the starting stock back
    if (req.method === 'POST' && url === '/api/reset') {
      fs.copyFileSync(SEED, CATALOG);
      return sendJson(res, 200, { reset: true });
    }
    // Your payment QR image. It is git-ignored, so it is never published.
    if (req.method === 'GET' && url === '/qr') {
      const name = ['qr.png', 'qr.jpg', 'qr.jpeg'].find((f) => fs.existsSync(path.join(PUBLIC, f)));
      if (name) {
        res.writeHead(200, { 'Content-Type': name.endsWith('png') ? 'image/png' : 'image/jpeg', 'Cache-Control': 'no-store' });
        return res.end(fs.readFileSync(path.join(PUBLIC, name)));
      }
    }
    // Static files (fixed list, so no path traversal)
    const file = url === '/' ? 'index.html' : url.slice(1);
    if (req.method === 'GET' && ['index.html', 'style.css', 'app.js'].includes(file)) {
      res.writeHead(200, { 'Content-Type': `${TYPES[path.extname(file)]}; charset=utf-8` });
      return res.end(fs.readFileSync(path.join(PUBLIC, file)));
    }
    sendJson(res, 404, { errors: [{ code: 'NOT_FOUND', message: 'Not found' }] });
  } catch (err) {
    console.error(err);
    sendJson(res, 500, { errors: [{ code: 'SERVER', message: 'Server error' }] });
  }
});

if (require.main === module) {
  server.listen(PORT, () => console.log(`PacketYard running on http://localhost:${PORT}`));
}
module.exports = server;
