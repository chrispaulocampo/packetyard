// Runs the real API against the real COBOL program, on a temporary catalog
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'shop-'));
process.env.CATALOG_FILE = path.join(dir, 'catalog.dat');
const server = require('../server');
let base;

test.before(() => new Promise((done) => server.listen(0, () => {
  base = `http://localhost:${server.address().port}`;
  done();
})));
test.after(() => { server.close(); fs.rmSync(dir, { recursive: true, force: true }); });

const post = async (url, items) => {
  const res = await fetch(base + url, { method: 'POST', body: JSON.stringify({ items }) });
  return { status: res.status, body: await res.json() };
};
const stock = async (code) =>
  (await (await fetch(base + '/api/products')).json()).products.find((p) => p.code === code).stock;

test('small order: no discount, shipping charged', async () => {
  const { status, body } = await post('/api/quote', [{ code: 'PP-24', qty: 2 }]);
  assert.strictEqual(status, 200);
  assert.deepStrictEqual(
    [body.subtotal, body.discount, body.vat, body.shipping, body.total],
    ['3200.00', '0.00', '384.00', '250.00', '3834.00']);
});

test('5% tier from 50,000', async () => {
  const { body } = await post('/api/quote', [{ code: 'SW-48P', qty: 2 }]);
  assert.deepStrictEqual(
    [body.discountPercent, body.discount, body.vat, body.shipping, body.total],
    [5, '3250.00', '7410.00', '0.00', '69160.00']);
});

test('10% tier from 150,000', async () => {
  const { body } = await post('/api/quote', [{ code: 'FW-100', qty: 4 }]);
  assert.deepStrictEqual([body.discountPercent, body.total], [10, '185068.80']);
});

test('bad quantities are rejected', async () => {
  for (const qty of ['0', '-1', '2.5', 'abc', '10000', '', '1 2', '+3', '1e3']) {
    const { status, body } = await post('/api/quote', [{ code: 'PP-24', qty }]);
    assert.strictEqual(status, 422, `qty "${qty}"`);
    assert.strictEqual(body.errors[0].code, 'BAD_QTY', `qty "${qty}"`);
  }
});

test('unknown product, empty order and injected lines are rejected', async () => {
  assert.strictEqual((await post('/api/quote', [{ code: 'NOPE', qty: 1 }])).body.errors[0].code, 'UNKNOWN_PRODUCT');
  assert.strictEqual((await post('/api/quote', [])).body.errors[0].code, 'EMPTY');
  assert.strictEqual((await post('/api/quote', [{ code: 'PP-24', qty: '1\nPP-24|5' }])).status, 400);
});

test('split lines cannot exceed stock', async () => {
  const { body } = await post('/api/orders', [{ code: 'FW-100', qty: 3 }, { code: 'FW-100', qty: 3 }]);
  assert.strictEqual(body.errors[0].code, 'NO_STOCK');
  assert.strictEqual(await stock('FW-100'), 5);
});

test('quote keeps stock, order reduces it, rejected order changes nothing', async () => {
  await post('/api/quote', [{ code: 'RK-12U', qty: 2 }]);
  assert.strictEqual(await stock('RK-12U'), 6);
  assert.strictEqual((await post('/api/orders', [{ code: 'RK-12U', qty: 2 }])).status, 200);
  assert.strictEqual(await stock('RK-12U'), 4);
  await post('/api/orders', [{ code: 'RK-12U', qty: 1 }, { code: 'AP-AX', qty: 999 }]);
  assert.strictEqual(await stock('RK-12U'), 4);
});

test('order history keeps every checkout and adds them up', async () => {
  const history = async () => (await fetch(base + '/api/orders')).json();
  const before = await history();
  const first = (await post('/api/orders', [{ code: 'PP-24', qty: 2 }])).body;
  await post('/api/quote', [{ code: 'PP-24', qty: 1 }]);
  await post('/api/orders', [{ code: 'PP-24', qty: 99 }]);
  await post('/api/orders', [{ code: 'CB-C6', qty: 1 }, { code: 'PP-24', qty: 1 }]);
  const after = await history();
  assert.strictEqual(after.count, before.count + 2);
  assert.strictEqual(after.units, before.units + 4);
  const [a, b] = after.orders.slice(-2);
  assert.strictEqual(a.total, first.total);
  assert.strictEqual(b.number, a.number + 1);
  assert.strictEqual(b.items.length, 2);
  const cents = (v) => Math.round(Number(v) * 100);
  assert.strictEqual(cents(after.spent), cents(before.spent) + cents(a.total) + cents(b.total));
});

test('reset puts the starting stock back', async () => {
  await post('/api/orders', [{ code: 'SW-24G', qty: 1 }]);
  assert.strictEqual(await stock('SW-24G'), 14);
  assert.strictEqual((await fetch(base + '/api/reset', { method: 'POST' })).status, 200);
  assert.strictEqual(await stock('SW-24G'), 15);
});
