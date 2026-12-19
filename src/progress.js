'use strict';
const Progress = ((D) => {
  const periods = ['day', 'week', 'month'],
    titles = ['Harian', 'Mingguan', 'Bulanan'];
  const jobs = [
    ['visits', 'Ambil hadiah harian', 1, 4, 18],
    ['played', 'Selesaikan laga', 1, 6, 24],
    ['rolls', 'Lempar dadu', 6, 45, 180],
    ['builds', 'Bangun atau rebut properti', 3, 18, 75],
    ['skills', 'Pakai jurus aktif', 1, 8, 35],
    ['draws', 'Tarik gacha', 3, 15, 60],
    ['laps', 'Lewati petak Mulai', 1, 7, 32],
    ['dragons', 'Ambil harta naga', 1, 6, 25],
    ['wins', 'Menangkan laga', 1, 3, 14],
  ];
  const chests = [
    [
      [500, 8],
      [1000, 15],
      [2000, 30],
    ],
    [
      [1800, 25],
      [3800, 55],
      [7500, 105],
    ],
  ];
  const milestones = [3, 6, 9];
  const date = (ms = Date.now()) => new Date(+ms + 25200000);
  function period(key, now = Date.now()) {
    const time = date(now);
    time.setUTCHours(0, 0, 0, 0);
    if (key === 'week') time.setUTCDate(time.getUTCDate() - ((time.getUTCDay() + 6) % 7));
    if (key === 'month') time.setUTCDate(1);
    const id = time.toISOString().slice(0, 10);
    if (key === 'month') time.setUTCMonth(time.getUTCMonth() + 1);
    else time.setUTCDate(time.getUTCDate() + (key === 'day' ? 1 : 7));
    return { id, end: new Date(+time - 25200000) };
  }
  function book(p, key, now) {
    const { id } = period(key, now);
    p.quests ??= {};
    if (p.quests[key]?.id !== id) p.quests[key] = { id, counts: {}, taken: [], opened: [] };
    return p.quests[key];
  }
  function add(p, stats, now) {
    for (const key of periods) {
      const { counts } = book(p, key, now);
      for (const [k] of jobs) if (stats[k] > 0) counts[k] = (counts[k] || 0) + stats[k];
    }
  }
  function status(p, key, now) {
    const idx = periods.indexOf(key),
      q = book(p, key, now);
    const goals = jobs.map(([k, title, ...needs], n) => {
      const target = needs[idx],
        count = Math.min(q.counts[k] || 0, target);
      return {
        title,
        count,
        target,
        done: count >= target,
        claimed: q.taken.includes(n),
        reward: [(150 + 50 * n) * [1, 5, 22][idx], (2 + Math.floor(n / 3)) * [1, 5, 20][idx]],
      };
    });
    const completed = goals.filter((x) => x.done).length;
    const boxes = (chests[idx] || []).map((reward, i) => ({
      reward,
      done: completed >= milestones[i],
      target: milestones[i],
      claimed: q.opened.includes(i),
    }));
    return { goals, boxes, completed, ready: [...goals, ...boxes].some((x) => x.done && !x.claimed) };
  }
  function claim(p, key, kind, n, now) {
    if (!periods.includes(key) || !['goals', 'boxes'].includes(kind) || !Number.isInteger(n)) return;
    const item = status(p, key, now)[kind][n];
    if (!item?.done || item.claimed) return;
    book(p, key, now)[kind === 'goals' ? 'taken' : 'opened'].push(n);
    p.coins += item.reward[0];
    p.gems += item.reward[1];
    return item.reward;
  }
  // Semua pembelian langsung melewati aturan yang sama, termasuk saat memulihkan profil lama.
  function buy(p, type, id, cur) {
    if (!['coins', 'gems'].includes(cur) || !['chars', 'dice', 'maps'].includes(type)) return false;
    const catalog = type === 'chars' ? D.characters : type === 'dice' ? D.dice : D.maps;
    const item = catalog.find((x) => x.id === id);
    if (!item || !['R', 'SR', 'SSR'].includes(item.rar)) return false;
    if (type === 'dice' ? p.ownedDice.includes(id) : type === 'chars' ? p.ownedChars[id] : p.ownedMaps[id])
      return false;
    const cost = cur === 'coins' ? item.buyCoins : item.buyGems;
    if (!(cost > 0) || !Number.isSafeInteger(p[cur]) || p[cur] < cost) return false;
    p[cur] -= cost;
    if (type === 'chars') p.ownedChars[id] = 1;
    if (type === 'dice') p.ownedDice.push(id);
    if (type === 'maps') {
      p.ownedMaps[id] = 1;
      p.activeTheme = id;
    }
    return true;
  }
  function buyMap(p, id, cur) {
    return buy(p, 'maps', id, cur);
  }
  const safeN = (v, max = 1e9) => (Number.isSafeInteger(v) && v >= 0 ? Math.min(v, max) : 0);
  const list = (v, options) => (Array.isArray(v) ? [...new Set(v.filter((i) => options.includes(i)))] : []);
  const levels = (obj, items, max = 3) =>
    Object.fromEntries(items.filter((o) => safeN(obj?.[o.id])).map((o) => [o.id, safeN(obj[o.id], max)]));
  // Sinkronisasi hanya memuat data permanen yang ada di katalog. Skor ranked disimpan terpisah.
  function clean(p) {
    const out = {
      playerName:
        (typeof p.playerName === 'string'
          ? p.playerName
              .replace(/[\x00-\x1f<>]/g, '')
              .trim()
              .slice(0, 16)
          : '') || 'Juragan',
    };
    for (const k of ['coins', 'gems', 'xp', 'wins', 'played', 'builds', 'draws']) out[k] = safeN(p[k]);
    out.ownedChars = { gatotkaca: 1, kancil: 1, nyai: 1, komo: 1, ...levels(p.ownedChars, D.characters) };
    out.pendants = levels(p.pendants, D.pendants);
    out.ownedDice = [
      ...new Set([
        'jati',
        'mendung',
        ...list(
          p.ownedDice,
          D.dice.map((d) => d.id),
        ),
      ]),
    ];
    out.ownedMaps = { pagi: 1, ...levels(p.ownedMaps, D.maps, 1) };
    out.selectedChar = Object.keys(out.ownedChars).includes(p.selectedChar) ? p.selectedChar : 'gatotkaca';
    out.selectedDice = out.ownedDice.includes(p.selectedDice) ? p.selectedDice : 'jati';
    out.activeTheme = Object.keys(out.ownedMaps).includes(p.activeTheme) ? p.activeTheme : 'pagi';
    out.equippedPendants = list(p.equippedPendants, Object.keys(out.pendants)).slice(0, 3);
    out.gift = typeof p.gift === 'string' ? p.gift.slice(0, 10) : '';
    out.pity = {
      key: typeof p.pity?.key === 'string' ? p.pity.key.slice(0, 7) : '',
      count: safeN(p.pity?.count, 29),
    };
    out.urPity = Object.fromEntries(
      Object.keys(D.pools)
        .filter((k) => k !== 'season')
        .map((k) => [k, safeN(p.urPity?.[k], D.urLimit - 1)]),
    );
    out.quests = {};
    for (const key of periods) {
      const q = p.quests?.[key];
      if (typeof q?.id !== 'string') continue;
      out.quests[key] = {
        id: q.id.slice(0, 10),
        counts: Object.fromEntries(jobs.map(([k]) => [k, safeN(q.counts?.[k])])),
        taken: list(
          q.taken,
          jobs.map((_, n) => n),
        ),
        opened: list(q.opened, [0, 1, 2]),
      };
    }
    return out;
  }
  return { periods, titles, period, add, status, claim, buy, buyMap, clean };
})(typeof module !== 'undefined' ? require('./data.js') : Data);
if (typeof module !== 'undefined') module.exports = Progress;
