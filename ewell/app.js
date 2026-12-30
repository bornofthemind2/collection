(function () {
  'use strict';

  const API = 'https://api.exchange.coinbase.com/products';
  const RANGES = { '24h': [900, 86400], '7d': [3600, 604800], '30d': [21600, 2592000] }; // [candle, window] seconds
  const STALE_MS = 20000;
  const KEY = 'ewell-wallet-v1';
  const $ = (id) => document.getElementById(id);
  const usd = (n) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
  const signed = (n, f) => (n < 0 ? '−' : '+') + f(Math.abs(n));
  const pct = (n) => n.toFixed(2) + '%';
  const coin = (n) => n.toLocaleString('en-US', { maximumFractionDigits: 8 });

  const ui = { asset: 'BTC', range: '24h', side: 'buy', mode: 'paper' };
  const quotes = {};
  let candles = [], points = [], pos = null;
  let candleRequest = 0, candleError = false;

  function load() {
    try { return Core.restore(localStorage.getItem(KEY)) || Core.newWallet(); } catch { return Core.newWallet(); }
  }
  let wallet = load();
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(wallet)); return true; } catch { return false; }
  }

  async function get(path) {
    const res = await fetch(`${API}/${path}`, { cache: 'no-store', signal: AbortSignal.timeout(10000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  }

  async function pollQuotes() {
    await Promise.allSettled(Core.ASSETS.map(async (a) => {
      const t = await get(`${a}-USD/ticker`);
      const q = { bid: Number(t.bid), ask: Number(t.ask), price: Number(t.price), at: Date.now() };
      if ([q.bid, q.ask, q.price].every((n) => Number.isFinite(n) && n > 0)) quotes[a] = q;
    }));
    render();
    setTimeout(pollQuotes, 5000);
  }

  async function loadCandles() {
    const mine = ++candleRequest;
    const [size, span] = RANGES[ui.range];
    try {
      const raw = await get(`${ui.asset}-USD/candles?granularity=${size}`);
      if (mine !== candleRequest) return; // coin or range changed while loading
      const from = Date.now() / 1000 - span;
      candles = raw.filter((c) => c[0] >= from).sort((a, b) => a[0] - b[0])
        .map((c) => ({ t: (c[0] + size) * 1000, open: c[3], p: c[4] }));
      candleError = false;
    } catch {
      if (mine !== candleRequest) return;
      candleError = true;
    }
    render();
  }

  const fresh = (a) => Boolean(quotes[a] && Date.now() - quotes[a].at < STALE_MS);

  function svg(tag, attrs, text) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const k in attrs) el.setAttribute(k, attrs[k]);
    if (text !== undefined) el.textContent = text;
    return el;
  }

  const EWE = `
    <line x1="0" y1="-900" x2="0" y2="-62" stroke="#d9b779" stroke-width="4"/>
    <path d="M-36 4 Q0 -132 36 4" fill="none" stroke="#8f9bb5" stroke-width="4"/>
    <g fill="#fff"><circle cx="-20" cy="-12" r="17"/><circle cx="20" cy="-12" r="17"/><circle cx="-12" cy="-32" r="15"/><circle cx="12" cy="-32" r="15"/><circle cx="0" cy="-14" r="20"/></g>
    <g fill="#3b3346"><ellipse cx="-22" cy="-23" rx="10" ry="5" transform="rotate(24 -22 -23)"/><ellipse cx="22" cy="-23" rx="10" ry="5" transform="rotate(-24 22 -23)"/><ellipse cx="0" cy="-16" rx="14" ry="18"/></g>
    <g fill="#fff"><circle cx="-6" cy="-21" r="5"/><circle cx="6" cy="-21" r="5"/></g>
    <g fill="#111"><circle id="eyeL" cx="-6" cy="-21" r="2.4"/><circle id="eyeR" cx="6" cy="-21" r="2.4"/></g>
    <path id="mouth" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/>
    <path d="M-38 2 H38 L30 46 H-30 Z" fill="#c9382a"/><path d="M-36 14 H36 M-33 33 H33" stroke="#7e1c13" stroke-width="4"/>`;

  const chart = $('chart');
  const plot = svg('g', {}), bucket = svg('g', { id: 'bucket' }), hover = svg('g', {});
  bucket.innerHTML = EWE; // fixed markup above, no outside data
  chart.append(plot, bucket, hover);

  function drawChart(change) {
    const w = chart.clientWidth, h = chart.clientHeight;
    plot.replaceChildren();
    hover.replaceChildren();
    $('tip').hidden = true;
    bucket.style.display = points.length > 1 ? '' : 'none';
    pos = null;
    if (points.length < 2) return;
    const prices = points.map((c) => c.p), lo = Math.min(...prices), hi = Math.max(...prices);
    const t0 = points[0].t, t1 = points[points.length - 1].t;
    const left = 14, right = w - 60, top = 125, bottom = h - 120;
    const x = (t) => left + (t - t0) / (t1 - t0) * (right - left);
    const y = (p) => hi === lo ? (top + bottom) / 2 : bottom - (p - lo) / (hi - lo) * (bottom - top);
    for (const [p, name, dy] of [[hi, 'High', -8], [lo, 'Low', 19]]) {
      plot.append(svg('line', { x1: left, x2: right, y1: y(p), y2: y(p), stroke: '#45527a' }));
      plot.append(svg('text', { x: left, y: y(p) + dy }, `${name} ${usd(p)}`));
    }
    plot.append(svg('rect', { x: 0, y: h - 62, width: w, height: 62, fill: '#2f6f9f' }));
    plot.append(svg('path', {
      d: points.map((c, i) => `${i ? 'L' : 'M'}${x(c.t).toFixed(1)} ${y(c.p).toFixed(1)}`).join(''),
      fill: 'none', stroke: '#8fd0f5', 'stroke-width': 2, 'stroke-linejoin': 'round',
    }));
    bucket.style.transform = `translate(${right}px, ${y(prices[prices.length - 1])}px)`;
    $('mouth').setAttribute('d', change < -1 ? 'M-5 -4 Q0 -9 5 -4' : change > 1 ? 'M-5 -8 Q0 -2 5 -8' : 'M-5 -6 H5');
    const look = change < -1 ? 2 : change > 1 ? -2 : 0;
    for (const id of ['eyeL', 'eyeR']) $(id).setAttribute('cy', -21 + look);
    chart.setAttribute('aria-label', `${ui.asset} over ${ui.range}: now ${usd(prices[prices.length - 1])}, ${signed(change, pct)}. High ${usd(hi)}, low ${usd(lo)}.`);
    pos = { x, y, left, right, top, bottom, t0, t1 };
  }

  const when = (t) => new Date(t).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

  chart.addEventListener('pointermove', (e) => {
    if (!pos) return;
    const box = chart.getBoundingClientRect(), px = e.clientX - box.left;
    const t = pos.t0 + (px - pos.left) / (pos.right - pos.left) * (pos.t1 - pos.t0);
    const c = points.reduce((a, b) => Math.abs(b.t - t) < Math.abs(a.t - t) ? b : a);
    const cx = pos.x(c.t), cy = pos.y(c.p);
    hover.replaceChildren(
      svg('line', { x1: cx, x2: cx, y1: pos.top, y2: pos.bottom, stroke: '#c9d3ea' }),
      svg('circle', { cx, cy, r: 5, fill: '#8fd0f5', stroke: '#202b47', 'stroke-width': 2 }));
    const tip = $('tip');
    tip.textContent = `${usd(c.p)} · ${when(c.t)}`;
    tip.hidden = false;
    tip.style.transform = `translate(${Math.max(4, Math.min(cx + 10, box.width - tip.offsetWidth - 4))}px, ${Math.max(4, cy - 44)}px)`;
  });
  chart.addEventListener('pointerleave', () => { hover.replaceChildren(); $('tip').hidden = true; });

  function order() {
    const amount = Core.parseUsd($('amount').value);
    if (amount === null) return { error: 'Enter a dollar amount, like 100 or 49.99.' };
    return Core.preview(wallet, ui.side, ui.asset, amount, quotes[ui.asset]);
  }

  function renderTicket() {
    const { asset, side, mode } = ui, verb = side === 'buy' ? 'Buy' : 'Sell';
    $('paper').hidden = mode !== 'paper';
    $('real').hidden = mode !== 'real';
    $('submit').textContent = `${verb} ${asset} with paper money`;
    $('submit').disabled = $('max').disabled = !fresh(asset);
    if (!fresh(asset)) $('summary').textContent = 'Trading is paused until a live price arrives.';
    else if (!$('amount').value.trim()) $('summary').textContent = `You can ${side} up to ${usd(Core.maxUsd(wallet, side, asset, quotes[asset]))}.`;
    else {
      const o = order();
      $('summary').textContent = o.error || (side === 'buy'
        ? `You get about ${coin(o.qty)} ${asset} at ${usd(o.price)}, after a ${usd(o.fee)} practice fee.`
        : `You get about ${usd(o.usd - o.fee)} for ${coin(o.qty)} ${asset}, after a ${usd(o.fee)} practice fee.`);
    }
    $('realNote').textContent = asset === 'BTC'
      ? 'Coinbase trades actual BTC. Uniswap uses your own crypto wallet and trades WBTC, an Ethereum token backed by bitcoin, against USDC.'
      : 'Coinbase uses your Coinbase account. Uniswap uses your own crypto wallet and trades ETH against USDC.';
    $('uniswap').href = Core.uniswapUrl(side, asset);
    $('uniswap').textContent = `${verb} ${asset === 'BTC' ? 'WBTC' : 'ETH'} on Uniswap`;
    $('coinbase').href = Core.coinbaseUrl(asset);
    $('coinbase').textContent = `${verb} ${asset} on Coinbase`;
  }

  function renderWallet() {
    const ready = Core.ASSETS.every((a) => quotes[a]);
    if (ready) {
      const total = Core.totalValue(wallet, quotes), gain = total - Core.START_CASH;
      $('total').textContent = usd(total);
      $('pnl').textContent = Math.abs(gain) < 0.005 ? 'No gain or loss yet' : `${signed(gain, usd)} since you started`;
    }
    const list = [];
    const row = (name, main, sub) => {
      const dt = document.createElement('dt'), dd = document.createElement('dd');
      dt.textContent = name;
      dd.textContent = main;
      if (sub) { const s = document.createElement('small'); s.textContent = sub; dd.append(s); }
      list.push(dt, dd);
    };
    row('Cash', usd(wallet.cash));
    for (const a of Core.ASSETS) {
      const held = wallet.coins[a];
      if (!held || !quotes[a]) row(a, held ? coin(held) : 'None');
      else { const v = held * quotes[a].bid; row(a, usd(v), `${coin(held)} ${a}, ${signed(v - wallet.cost[a], usd)}`); }
    }
    $('holdings').replaceChildren(...list);
    $('trades').replaceChildren(...(wallet.trades.length ? wallet.trades.map((t) => {
      const li = document.createElement('li'), a = document.createElement('span'), b = document.createElement('span');
      a.textContent = `${t.side === 'buy' ? 'Bought' : 'Sold'} ${usd(t.usd)} of ${t.asset}`;
      b.textContent = when(t.at);
      li.append(a, b);
      return li;
    }) : [Object.assign(document.createElement('li'), { textContent: 'None yet. Pick an amount and make your first trade.' })]));
  }

  function render() {
    const q = quotes[ui.asset], live = fresh(ui.asset);
    $('price').textContent = q ? usd(q.price) : '…';
    points = candles.map((c) => ({ t: c.t, p: c.p })).filter((c) => !q || c.t < q.at);
    if (points.length && q) points.push({ t: q.at, p: q.price });
    const change = points.length > 1 ? (points[points.length - 1].p / candles[0].open - 1) * 100 : 0;
    $('change').textContent = points.length > 1 ? `${signed(change, pct)} in ${ui.range}` : '';
    const [a, b] = points.length > 1 ? Core.caption(change, wallet.coins[ui.asset] > 0) : ['', ''];
    $('memeTop').textContent = a;
    $('memeBottom').textContent = b;
    drawChart(change);
    $('rows').replaceChildren(...points.slice().reverse().map((c) => {
      const tr = document.createElement('tr');
      for (const s of [when(c.t), usd(c.p)]) { const td = document.createElement('td'); td.textContent = s; tr.append(td); }
      return tr;
    }));
    $('feed').classList.toggle('bad', !live);
    $('feed').textContent = !live ? 'No live price right now. Check your connection; Ewell keeps retrying.'
      : candleError ? 'Live price from Coinbase. The chart could not be updated and will retry within a minute.'
        : 'Live price from Coinbase, updated every 5 seconds.';
    renderTicket();
    renderWallet();
  }

  for (const [key, attr] of [['asset', 'data-asset'], ['range', 'data-range'], ['side', 'data-side'], ['mode', 'data-mode']]) {
    const buttons = document.querySelectorAll(`[${attr}]`);
    buttons.forEach((btn) => btn.addEventListener('click', () => {
      ui[key] = btn.getAttribute(attr);
      buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      $('result').textContent = '';
      if (key === 'asset' || key === 'side') $('amount').value = '';
      if (key === 'asset' || key === 'range') { candles = []; loadCandles(); }
      render();
    }));
  }

  $('amount').addEventListener('input', renderTicket);
  $('max').addEventListener('click', () => {
    $('amount').value = Core.maxUsd(wallet, ui.side, ui.asset, quotes[ui.asset]).toFixed(2);
    renderTicket();
  });
  $('ticket').addEventListener('submit', (e) => {
    e.preventDefault();
    if (ui.mode !== 'paper' || !fresh(ui.asset)) return;
    const o = order();
    if (o.error) { $('result').textContent = o.error; return; }
    wallet = Core.execute(wallet, o, Date.now());
    const saved = save();
    $('amount').value = '';
    render();
    $('result').textContent = `${o.side === 'buy' ? 'Bought' : 'Sold'} ${coin(o.qty)} ${o.asset} at ${usd(o.price)}.` +
      (saved ? '' : ' This browser blocked saving, so it will be lost when you close the page.');
  });
  $('reset').addEventListener('click', () => {
    if (!confirm('Erase your paper trades and start over with $10,000?')) return;
    wallet = Core.newWallet();
    save();
    $('result').textContent = '';
    render();
  });
  // Keep two open tabs on the same wallet.
  addEventListener('storage', (e) => { if (e.key === KEY) { wallet = load(); render(); } });
  addEventListener('resize', render);

  render();
  pollQuotes();
  loadCandles();
  setInterval(loadCandles, 60000);
})();
