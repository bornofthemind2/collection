const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('./core.js');

const q = { bid: 99, ask: 101 };
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, `${a} != ${b}`);
const trade = (w, side, usd, quote = q) => C.execute(w, C.preview(w, side, 'BTC', usd, quote), 1);

test('a buy fills at the ask and charges the fee once', () => {
  const w = trade(C.newWallet(), 'buy', 1000);
  near(w.cash, 9000);
  near(w.coins.BTC, 995 / 101);
  near(w.cost.BTC, 1000);
});

test('a partial sell fills at the bid and reduces cost in proportion', () => {
  const b = trade(C.newWallet(), 'buy', 1000);
  const s = trade(b, 'sell', 99);
  near(s.coins.BTC, b.coins.BTC - 1);
  near(s.cash, 9000 + 99 * 0.995);
  near(s.cost.BTC, 1000 * (1 - 1 / b.coins.BTC));
});

test('selling the maximum leaves no dust', () => {
  const b = trade(C.newWallet(), 'buy', 1234.56);
  const s = trade(b, 'sell', C.maxUsd(b, 'sell', 'BTC', q));
  assert.equal(s.coins.BTC, 0);
  assert.equal(s.cost.BTC, 0);
});

test('buying the maximum leaves zero cash', () => {
  assert.equal(trade(C.newWallet(), 'buy', 10000).cash, 0);
});

test('orders over the balance or under $1 are refused', () => {
  const w = C.newWallet();
  assert.ok(C.preview(w, 'buy', 'BTC', 10000.01, q).error);
  assert.ok(C.preview(w, 'sell', 'BTC', 5, q).error);
  assert.ok(C.preview(w, 'buy', 'BTC', 0.5, q).error);
  assert.throws(() => C.execute(w, { error: 'no' }, 1));
});

test('amount parsing', () => {
  assert.equal(C.parseUsd('$1,250.50'), 1250.5);
  for (const bad of ['', '.', '-5', '1e9', 'abc', '1.234', '0', 'NaN']) assert.equal(C.parseUsd(bad), null, bad);
});

test('saved wallets survive a round trip and damaged ones are rejected', () => {
  const w = trade(C.newWallet(), 'buy', 50);
  assert.deepEqual(C.restore(JSON.stringify(w)), w);
  for (const bad of [null, '', '{}', '{"cash":-1}', JSON.stringify({ ...w, trades: [{ side: '<img>' }] })]) assert.equal(C.restore(bad), null);
});

test('real-trade links point the right way round', () => {
  const buy = new URL(C.uniswapUrl('buy', 'ETH'));
  const sell = new URL(C.uniswapUrl('sell', 'ETH'));
  assert.equal(buy.searchParams.get('outputCurrency'), 'ETH');
  assert.equal(sell.searchParams.get('inputCurrency'), 'ETH');
  assert.equal(buy.searchParams.get('inputCurrency'), sell.searchParams.get('outputCurrency'));
});

test('token addresses match the Uniswap token list exactly, including checksum case', () => {
  const p = new URL(C.uniswapUrl('buy', 'BTC')).searchParams;
  assert.equal(p.get('inputCurrency'), '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48');
  assert.equal(p.get('outputCurrency'), '0x2260FAC5E5542a773Aa44fBCfeDf7C193bc2C599');
});
