// Trading rules with no page code, so they can be tested with `node --test`.
(function (root) {
  'use strict';

  const START_CASH = 10000;
  const FEE_RATE = 0.005; // practice fee, so paper results aren't flattering
  const ASSETS = ['BTC', 'ETH'];

  // Ethereum mainnet. Uniswap trades BTC as WBTC, a token backed by bitcoin.
  const USDC = '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48';
  const UNISWAP_TOKEN = {
    BTC: '0x2260FAC5E5542a773Aa44fBCfeDf7C193bc2C599',
    ETH: 'ETH',
  };

  function newWallet() {
    return { cash: START_CASH, coins: { BTC: 0, ETH: 0 }, cost: { BTC: 0, ETH: 0 }, trades: [] };
  }

  function parseUsd(text) {
    const clean = String(text).trim().replace(/^\$/, '').replace(/,/g, '');
    if (!/^(\d+(\.\d{0,2})?|\.\d{1,2})$/.test(clean)) return null;
    const n = Number(clean);
    return Number.isFinite(n) && n > 0 ? n : null;
  }

  // The most that can be entered on this side, in whole cents, rounded down.
  function maxUsd(wallet, side, asset, quote) {
    const raw = side === 'buy' ? wallet.cash : wallet.coins[asset] * quote.bid;
    return Math.floor(raw * 100 + 1e-6) / 100;
  }

  // Buys fill at the ask and sells at the bid. `usd` is the order size before the fee.
  function preview(wallet, side, asset, usd, quote) {
    if (!ASSETS.includes(asset) || !['buy', 'sell'].includes(side)) throw new Error('Unknown order');
    if (!(usd >= 1)) return { error: 'Enter at least $1.' };
    const max = maxUsd(wallet, side, asset, quote);
    if (usd > max) {
      return { error: side === 'buy' ? 'That is more than your paper cash.' : `That is more ${asset} than you hold.` };
    }
    const all = usd === max;
    const fee = usd * FEE_RATE;
    if (side === 'buy') {
      const spend = all ? wallet.cash : usd;
      return { side, asset, usd: spend, fee, price: quote.ask, qty: (spend - fee) / quote.ask };
    }
    const qty = all ? wallet.coins[asset] : usd / quote.bid;
    return { side, asset, usd, fee, price: quote.bid, qty };
  }

  function execute(wallet, order, now) {
    if (order.error) throw new Error(order.error);
    const { side, asset, usd, fee, qty, price } = order;
    const next = { cash: wallet.cash, coins: { ...wallet.coins }, cost: { ...wallet.cost }, trades: wallet.trades };
    if (side === 'buy') {
      next.cash = Math.max(0, wallet.cash - usd);
      next.coins[asset] += qty;
      next.cost[asset] += usd;
    } else {
      const share = qty / wallet.coins[asset];
      next.cash += usd - fee;
      next.coins[asset] = share >= 1 ? 0 : wallet.coins[asset] - qty;
      next.cost[asset] = share >= 1 ? 0 : wallet.cost[asset] * (1 - share);
    }
    next.trades = [{ side, asset, usd, fee, qty, price, at: now }, ...wallet.trades].slice(0, 100);
    return next;
  }

  function totalValue(wallet, quotes) {
    return ASSETS.reduce((sum, a) => sum + wallet.coins[a] * quotes[a].bid, wallet.cash);
  }

  // Saved data can be damaged or edited; anything odd is rejected as a whole.
  function restore(json) {
    try {
      const w = JSON.parse(json);
      const ok = (n) => typeof n === 'number' && Number.isFinite(n) && n >= 0;
      const tradeOk = (t) => t && ['buy', 'sell'].includes(t.side) && ASSETS.includes(t.asset) &&
        [t.usd, t.fee, t.qty, t.price, t.at].every(ok);
      if (ok(w.cash) && ASSETS.every((a) => ok(w.coins[a]) && ok(w.cost[a])) &&
        Array.isArray(w.trades) && w.trades.every(tradeOk)) return w;
    } catch { /* fall through */ }
    return null;
  }

  function uniswapUrl(side, asset) {
    const coin = UNISWAP_TOKEN[asset];
    const q = new URLSearchParams({
      chain: 'mainnet',
      inputCurrency: side === 'buy' ? USDC : coin,
      outputCurrency: side === 'buy' ? coin : USDC,
    });
    return `https://app.uniswap.org/swap?${q}`;
  }

  function coinbaseUrl(asset) {
    return `https://www.coinbase.com/advanced-trade/spot/${asset}-USD`;
  }

  function caption(changePct, holding) {
    if (changePct <= -5) return holding ? ['I BOUGHT THE DIP', 'THE DIP HAD A BASEMENT'] : ['WATCHING THE CRASH', 'FROM A SAFE BUCKET'];
    if (changePct < -1) return holding ? ['THIS IS FINE', 'WOOL GROWS BACK'] : ['IS THIS THE DIP', 'OR THE PRE-DIP'];
    if (changePct <= 1) return ['NOTHING IS HAPPENING', 'I HAVE CHECKED 47 TIMES'];
    if (changePct < 5) return holding ? ['UP A LITTLE', 'TELLING EVERYONE'] : ['IT WENT UP', 'WITHOUT ME'];
    return holding ? ['I AM A GENIUS', 'PLEASE DO NOT ASK ABOUT LAST WEEK'] : ['BUYING AT THE TOP', 'IS ALSO A STRATEGY'];
  }

  const api = { START_CASH, FEE_RATE, ASSETS, newWallet, parseUsd, maxUsd, preview, execute, totalValue, restore, uniswapUrl, coinbaseUrl, caption };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Core = api;
})(globalThis);
