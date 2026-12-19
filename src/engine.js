// Aturan tanpa DOM. Perintah yang sama dijalankan di browser atau di ruang Node.js.
const Engine = ((D) => {
  const k = (n) => Math.round(n / 1000) * 1000;
  const rp = (n) => 'Rp' + n.toLocaleString('id-ID');
  const lvName = ['Kapling', 'Vila', 'Hotel', 'Landmark'];
  const effects = {
    saham: ['Dana usaha', 'Dapatkan 125 ribu untuk berinvestasi.'],
    tameng: ['Perisai', 'Bebas satu kali sewa atau pajak.'],
    arah: ['Kompas', 'Pilih tepat berapa langkah yang akan ditempuh (2–12).'],
    arus: ['Arus emas', 'Terima 20 ribu per langkah dari lemparan berikutnya.'],
    pesta: ['Pesta rakyat', 'Gandakan sewa satu properti. Jika belum punya, terima 120 ribu.'],
    terbang: ['Terbang', 'Langsung menuju petak yang dipilih. Sekali per laga.'],
  };
  const classes = {
    lutung: 'terbang',
    jonggrang: 'saham',
    cindaku: 'pesta',
    burung: 'tameng',
    biwar: 'arah',
    rangda: 'pesta',
    keong: 'tameng',
    basuki: 'arus',
    gatotkaca: 'arah',
    garuda: 'arus',
    kancil: 'tameng',
    buto: 'saham',
    nyai: 'pesta',
    hanoman: 'arus',
    timun: 'saham',
    barong: 'pesta',
    srikandi: 'tameng',
    pocong: 'arah',
    pitung: 'saham',
    kunti: 'pesta',
    cindelaras: 'arus',
    mandalika: 'tameng',
    cenderawasih: 'terbang',
    beji: 'saham',
    saweri: 'arah',
    malin: 'tameng',
    komo: 'arah',
  };
  const skill = (id) => ({ id: classes[id], name: effects[classes[id]][0], desc: effects[classes[id]][1] });
  const baseTile = (t) => ({ ...t, owner: null, level: 0, mult: 1 });
  const ranges = [
    [2, 4],
    [5, 6],
    [7, 8],
    [9, 10],
    [11, 12],
  ];
  const valid = (n) => Number.isInteger(n);
  function pair(sum, parity, rng = Math.random) {
    const choices = [];
    for (let i = 1; i <= 6; i++)
      for (let j = 1; j <= 6; j++) {
        const s = i + j;
        if ((!sum || (s >= sum[0] && s <= sum[1])) && (parity == null || s % 2 === parity))
          choices.push([i, j]);
      }
    return D.randomItem(choices, rng);
  }
  class Game {
    constructor(seats, map = 'pagi', limit = 12, rng = Math.random) {
      this.rng = rng;
      this.map = map;
      this.limit = limit;
      this.players = seats.map(({ name, hero, star = 1, bot = false, dice = 'jati', items = {} }, id) => ({
        id,
        name,
        hero,
        star,
        bot,
        dice,
        items,
        cash:
          D.cash +
          (hero === 'burung' ? 250000 : 0) +
          (hero === 'buto' ? 120000 : hero === 'pitung' ? 100000 : 0) +
          (star - 1) * 50000,
        pos: 0,
        lap: 0,
        out: false,
        jail: 0,
        free: 0,
        fly: false,
        rescues: 0,
        odds: 3,
        shield: false,
        tide: false,
        target: 0,
        cooldown: 0,
        protection: hero === 'barong',
        streak: 0,
        lastDragon: 0,
        builds: 0,
        rolls: 0,
      }));
      this.tiles = D.tiles.map(baseTile);
      this.phase = 'deal';
      this.round = 1;
      this.active = 0;
      this.log = [];
      this.outs = [];
      this.order = [];
      this.drawn = [];
      this.queue = [];
      this.seq = 0;
      this.deck = D.shuffle(
        this.players.map((p) => p.id + 1),
        rng,
      );
    }
    static restore(state, rng = Math.random) {
      return Object.assign(Object.create(Game.prototype), state, { rng, queue: [] });
    }
    state() {
      const { rng, queue, ...state } = this;
      return state;
    }
    get p() {
      return this.players[this.active];
    }
    get tile() {
      return this.tiles[this.p.pos];
    }
    get dragon() {
      return this.map === 'kayangan' || this.round % (this.map === 'malam' ? 2 : 3) === 0;
    }
    event(type, text = '', extra = {}) {
      this.queue.push({ type, text, p: this.active, pos: this.p.pos, ...extra });
      if (text) this.log = [{ round: this.round, p: this.active, text }, ...this.log].slice(0, 50);
    }
    power(name, detail, p = this.p) {
      this.event('power', name + ' · ' + detail, { title: name, detail, p: p.id, pos: p.pos });
    }
    item(id, p = this.p) {
      return D.charm[id].vals[(p.items[id] || 0) - 1] || 0;
    }
    proc(id, p = this.p) {
      return !!p.items[id] && this.rng() < this.item(id, p);
    }
    money(n, p = this.p, title = '') {
      p.cash += n;
      this.event('money', (title ? title + ' · ' : '') + (n > 0 ? '+' : '−') + rp(Math.abs(n)), {
        n,
        p: p.id,
        pos: p.pos,
      });
    }
    holdings(p = this.p) {
      return this.tiles.filter((t) => t.owner === p.id);
    }
    worth(t, l = t.level) {
      return k(t.cost * (t.type === 'tourism' ? 1 : [1, 1.55, 2.3, 3.45][l]));
    }
    sellValue(t, p = this.p) {
      return k(this.worth(t) * (p.hero === 'beji' ? 1 : 0.75));
    }
    score(p) {
      return p.cash + this.holdings(p).reduce((sum, t) => sum + this.worth(t), 0);
    }
    mono(id, g) {
      return this.tiles.filter((t) => t.group === g).every((t) => t.owner === id);
    }
    islands(id) {
      return this.tiles.filter((t) => t.owner === id && t.type === 'tourism').length;
    }
    rent(t, p = this.p) {
      if (t.owner == null || t.owner === p?.id) return 0;
      const o = this.players[t.owner];
      let r =
        t.type === 'tourism'
          ? (this.islands(o.id) >= 2 ? 350000 : 150000) * (o.hero === 'nyai' ? 1.5 : 1)
          : t.cost *
            [0.45, 0.9, 1.65, 3.1][t.level] *
            (this.mono(o.id, t.group) ? 2 : 1) *
            (o.hero === 'garuda' ? 1.15 : 1);
      if (o.hero === 'kunti' && t.type === 'city') r += 70000;
      if (o.hero === 'cindaku' && t.type === 'city') r *= 1.25;
      if (p) r *= 1 - this.item('talawang', p);
      if (p?.hero === 'kancil') r *= [0.85, 0.8, 0.75][p.star - 1];
      if (p?.hero === 'pitung' && p.cash < 600000) r *= 0.5;
      return k(r * t.mult);
    }
    takeover(t, p = this.p) {
      return k(this.worth(t) * 1.65 * (p.hero === 'hanoman' ? 0.65 : 1) * (1 - this.item('akik', p)));
    }
    builds(t = this.tile, p = this.p) {
      const cur = t.owner === null ? -1 : t.level;
      const max = t.type === 'tourism' ? 0 : cur < 0 ? 2 : 3,
        options = [];
      let cost = 0;
      for (let lv = cur + 1; lv <= max; lv++) {
        let m = p.hero === 'buto' ? [0.8, 0.76, 0.72][p.star - 1] : 1;
        if ((p.hero === 'mandalika' && t.type === 'tourism') || (p.hero === 'malin' && lv === 3)) m *= 0.5;
        if (p.hero === 'jonggrang') m *= 0.75;
        if (p.hero === 'beji' && cur >= 0) m *= 0.7;
        cost += k(t.cost * [1, 0.55, 0.75, 1.15][lv] * m);
        const before = t.owner;
        t.owner = p.id;
        const income = this.rent({ ...t, level: lv }, null);
        t.owner = before;
        options.push({ lv, cost, income, title: t.type === 'tourism' ? 'Pulau wisata' : lvName[lv] });
      }
      return options;
    }
    // Setiap perintah harus sesuai dengan tahap aktif. Satu tindakan = satu urutan animasi.
    act(cmd, val) {
      this.queue = [];
      const p = this.p,
        t = this.tile,
        phase = this.phase;
      if (phase === 'deal' && cmd === 'card' && valid(val) && this.deck[val]) {
        const rank = this.deck[val];
        this.deck[val] = 0;
        this.drawn[val] = p.id;
        this.order[rank - 1] = p.id;
        this.event('card', 'Urutan ke-' + rank, { rank, slot: val });
        if (this.deck.some(Boolean)) this.active++;
        else {
          this.active = this.order[0];
          this.begin();
        }
      } else if (phase === 'roll' && cmd === 'dragon' && this.dragon && p.lastDragon !== this.round) {
        p.lastDragon = this.round;
        this.power('Naga laut', 'Peti harta ditemukan!');
        p.dragons = (p.dragons || 0) + 1;
        this.money(
          (this.map === 'kayangan' ? 60000 : this.map === 'malam' ? 100000 : 75000) *
            (p.hero === 'komo' ? 2 : 1) +
            (p.hero === 'biwar' ? 200000 : 0),
        );
      } else if (
        phase === 'roll' &&
        cmd === 'power' &&
        p.cooldown === 0 &&
        !p.shield &&
        !p.tide &&
        !p.target &&
        !p.jail
      ) {
        p.skills = (p.skills || 0) + 1;
        const a = skill(p.hero);
        this.power(a.name, a.desc);
        p.cooldown = a.id === 'terbang' ? 999 : 3;
        if (a.id === 'tameng') p.shield = true;
        if (a.id === 'arah') this.phase = 'aim';
        if (a.id === 'saham') this.money(125000);
        if (a.id === 'arus') p.tide = true;
        if (a.id === 'terbang') this.phase = 'flight';
        if (a.id === 'pesta') this.festival('roll', 120000);
      } else if (phase === 'aim' && cmd === 'target' && valid(val) && val >= 2 && val <= 12) {
        p.target = val;
        this.phase = 'roll';
      } else if (
        phase === 'roll' &&
        cmd === 'roll' &&
        valid(val?.zone) &&
        val.zone >= -1 &&
        val.zone <= 4 &&
        [null, 0, 1].includes(val.oe) &&
        (val.oe === null || p.odds > 0)
      ) {
        this.roll(val.zone, val.oe);
      } else if (
        phase === 'build' &&
        cmd === 'build' &&
        this.builds().some((x) => x.lv === val && x.cost <= p.cash)
      ) {
        const b = this.builds().find((x) => x.lv === val);
        this.money(-b.cost);
        t.owner = p.id;
        t.level = b.lv;
        p.builds++;
        this.event('build', t.name + ' · ' + (t.level === 3 ? t.lmName : b.title));
        if (p.hero === 'keong') this.money(80000, p, 'Cahaya Cangkang');
        if (this.map === 'istana') this.money(35000, p, 'Istana Keong Mas');
        if (p.items.cangkang) this.money(this.item('cangkang'), p, 'Cangkang Surya');
        if (p.hero === 'timun') {
          this.power('Benih Emas', 'Hasil panen');
          this.money(45000);
        }
        if (this.proc('gamelan')) this.doubleRent(t, 'Gamelan Emas');
        if (t.level < 3 && t.type === 'city' && this.proc('cincin_garuda')) this.landmark('Cincin Garuda');
        this.finish();
      } else if (phase === 'take' && cmd === 'take' && this.takeover(t) <= p.cash) {
        const cost = this.takeover(t);
        this.money(-cost);
        this.money(cost, this.players[t.owner], 'Akuisisi');
        t.owner = p.id;
        p.builds++;
        if (p.hero === 'hanoman') {
          t.level = 3;
          this.power('Lompatan Putih', t.lmName);
        }
        this.event('build', 'Mengambil alih ' + t.name);
        if (t.level === 2 && this.builds().some((x) => x.cost <= p.cash) && !this.victory())
          this.phase = 'build';
        else if (this.phase !== 'end') this.finish();
      } else if (['build', 'take'].includes(phase) && cmd === 'skip') {
        this.finish();
      } else if (phase === 'jail' && cmd === 'jail' && ['roll', 'pay', 'free'].includes(val)) {
        if (val === 'pay' && p.cash >= D.bail) {
          this.money(-D.bail);
          p.jail = 0;
        } else if (val === 'free' && p.free) {
          p.free--;
          p.jail = 0;
        } else if (val !== 'roll') return null;
        this.phase = 'roll';
      } else if (phase === 'flight' && cmd === 'tile' && this.targets().includes(val)) {
        p.fly = false;
        this.move(val, true, val < p.pos);
        this.landed();
      } else if (phase === 'festival' && cmd === 'tile' && this.targets().includes(val)) {
        this.doubleRent(this.tiles[val], 'Festival');
        if (this.afterParty === 'roll') this.phase = 'roll';
        else this.finish();
      } else if (phase === 'fate' && cmd === 'fate') {
        this.chance();
      } else if (phase === 'sell' && cmd === 'sell' && Array.isArray(val)) {
        const sold = this.holdings().filter((x) => val.includes(x.id));
        if (p.cash + sold.reduce((a, x) => a + this.sellValue(x), 0) < this.debt.amount) return null;
        for (const x of sold) {
          this.money(this.sellValue(x), p, 'Menjual ' + x.name);
          this.tiles[x.id] = baseTile(D.tiles[x.id]);
        }
        this.charge(this.debt.amount, this.debt.to);
      } else return null;
      this.seq++;
      return this.queue;
    }
    targets() {
      if (this.phase === 'festival') return this.holdings().map((x) => x.id);
      return this.tiles.filter((x) => x.id !== this.p.pos && x.id !== 7 && x.id !== 21).map((x) => x.id);
    }
    begin() {
      const p = this.p;
      this.phase = 'roll';
      if (p.fly) this.phase = 'flight';
      else if (p.jail) {
        if (this.proc('payung')) {
          p.jail = 0;
          this.power('Payung Agung', 'Bebas dari Gili');
        } else this.phase = 'jail';
      }
    }
    roll(zone, oe) {
      const p = this.p,
        skin = p.dice;
      if (p.target) oe = null;
      if (oe !== null) p.odds--;
      const acc =
        p.hero === 'srikandi'
          ? 1
          : Math.min(
              0.95,
              (p.hero === 'garuda' ? 0.8 : 0.65) +
                ({ mendung: 0.08, majapahit: 0.14, pusaka: 0.1, macan: 0.18, singa: 0.12 }[skin] || 0),
            );
      const aim = p.target ? [p.target, p.target] : zone >= 0 && this.rng() < acc ? ranges[zone] : null;
      let [d1, d2] = pair(aim, oe, this.rng);
      let boost = '';
      if (!p.target) {
        if (skin === 'zamrud' && oe === 0 && d1 !== d2 && this.rng() < 0.12) {
          d2 = d1;
          boost = 'Zamrud Segara';
        }
        if (oe === null && Math.abs(d1 - d2) === 1 && this.proc('keris')) {
          d2 = d1;
          boost = 'Keris Sakti';
        }
      }
      const plus = !p.target && oe === null && skin === 'pusaka' && this.rng() < 0.18 ? 1 : 0;
      const steps = d1 + d2 + plus,
        double = d1 === d2;
      p.rolls++;
      p.target = 0;
      this.event('dice', d1 + ' + ' + d2 + (plus ? ' + 1' : '') + ' · ' + steps + ' langkah', {
        d1,
        d2,
        steps,
        skin,
      });
      if (
        (skin === 'macan' && double) ||
        (skin === 'komodo' && steps >= 8) ||
        (skin === 'singa' && steps % 2 === 1)
      ) {
        this.power(D.die[skin].name, 'Berkah dadu');
        this.money({ macan: 90000, komodo: 65000, singa: 50000 }[skin]);
      }
      if (p.hero === 'basuki') this.money(steps * 12000, p, 'Sang Penjaga');
      if (p.items.sisik) this.money(steps * this.item('sisik'), p, 'Mustika Basuki');
      if (boost) this.power(boost, 'Dadu kembar!');
      if (plus) this.power('Keris Pusaka', 'Bonus satu langkah');
      if (p.tide) {
        p.tide = false;
        this.money(steps * 20000, p, 'Arus emas');
      }
      if (p.jail > 0) {
        if (double) {
          p.jail = 0;
          this.event('notice', 'Bebas dari Gili!');
        } else {
          p.jail--;
          this.event(
            'notice',
            p.jail ? 'Masih terasing ' + p.jail + ' giliran' : 'Bebas pada giliran berikutnya',
          );
          return this.finish();
        }
      }
      p.streak = double ? p.streak + 1 : 0;
      if (double) {
        if (p.streak >= 3) return this.isolate();
        if (skin === 'majapahit') {
          this.power('Emas Majapahit', 'Bonus kembar');
          this.money(50000);
        }
        if (p.hero === 'komo' || p.hero === 'srikandi')
          this.money(p.hero === 'komo' ? 100000 : 40000, p, D.hero[p.hero].skill);
      }
      this.move((p.pos + steps) % 28, false, p.pos + steps >= 28);
      if (double) {
        const chance = p.hero === 'gatotkaca' ? [0.32, 0.4, 0.48][p.star - 1] : p.hero === 'garuda' ? 0.2 : 0;
        if (chance && this.rng() < chance && this.landmark(D.hero[p.hero].skill)) return this.finish();
        if (this.proc('cincin_garuda') && this.landmark('Cincin Garuda')) return this.finish();
      }
      this.landed();
    }
    move(to, fly, pass = false) {
      const p = this.p,
        from = p.pos;
      p.pos = to;
      this.event('move', 'Tiba di ' + this.tile.name, { from, to, fly });
      if (pass) {
        p.lap++;
        if (p.hero === 'barong') p.protection = true;
        let pay = D.salary + (this.map === 'pagi' ? 50000 : 0);
        if (p.hero === 'lutung') pay += 180000;
        if (p.hero === 'kancil') pay = k(pay * 1.12);
        if (p.hero === 'saweri') {
          pay += 150000;
          p.odds++;
        }
        if (p.items.akik) pay += D.charm.akik.bonus[p.items.akik - 1];
        this.money(pay, p, 'Gaji');
      }
    }
    landmark(title) {
      const t = this.holdings()
        .filter((x) => x.type === 'city' && x.level < 3)
        .sort((a, b) => b.cost - a.cost)[0];
      if (!t) return false;
      this.power(title, 'Landmark gratis di ' + t.name);
      if (t.id !== this.p.pos) this.move(t.id, true);
      t.level = 3;
      this.p.builds++;
      this.event('build', t.lmName);
      return true;
    }
    landed() {
      const p = this.p,
        t = this.tile;
      if (t.kind === 'jail') return this.isolate();
      if (t.kind === 'travel') {
        p.fly = true;
        if (p.hero === 'mandalika') this.money(100000, p, 'Nyale Bercahaya');
        this.event('notice', 'Pilih tujuan pada giliran berikutnya');
      }
      if (t.kind === 'festival') return this.festival('finish', 100000);
      if (t.type === 'tax') return this.tax(Math.max(90000, this.holdings().length * 45000));
      if (t.type === 'chance') {
        this.fate = D.randomItem(D.cards, this.rng).id;
        this.phase = 'fate';
        return;
      }
      if (t.cost) {
        if (t.owner !== null && t.owner !== p.id) return this.payRent(t);
        const opts = this.builds();
        if (opts.some((b) => b.cost <= p.cash)) {
          this.phase = 'build';
          return;
        }
        if (opts.length) this.event('notice', 'Kas belum cukup untuk membangun');
      }
      this.finish();
    }
    isolate() {
      const p = this.p;
      if (p.pos !== 7) this.move(7, true);
      p.streak = 0;
      if (p.hero === 'pocong') {
        this.power('Lompat Malam', 'Bebas dari Gili');
        this.money(90000);
      } else {
        p.jail = 3;
        this.event('notice', 'Terasing di Gili selama 3 giliran');
      }
      this.finish();
    }
    festival(next, fallback) {
      if (!this.holdings().length) {
        this.money(fallback, this.p, 'Bonus festival');
        if (next === 'finish') this.finish();
        return;
      }
      this.phase = 'festival';
      this.afterParty = next;
    }
    doubleRent(t, title) {
      t.mult = Math.min(8, t.mult * (this.map === 'senja' ? 3 : 2));
      this.power(title, 'Sewa ' + t.name + ' ×' + t.mult);
    }
    chance() {
      const p = this.p,
        c = D.cards.find((x) => x.id === this.fate);
      this.event('notice', c.title);
      if (p.hero === 'cindelaras') this.money(110000, p, 'Kokok Fajar');
      if (
        !c.good &&
        (p.hero === 'rangda' || this.proc('barong') || (p.hero === 'nyai' && this.rng() < 0.32))
      ) {
        this.power('Pelindung', 'Kartu buruk ditangkis');
        return this.finish();
      }
      switch (c.id) {
        case 'bonus':
          this.money(250000);
          break;
        case 'gostart':
          this.move(0, true, true);
          break;
        case 'tax':
          return this.tax(150000, true);
        case 'festival':
          this.move(14, true);
          return this.festival('finish', 100000);
        case 'jailfree':
          p.free++;
          break;
        case 'fly':
          p.fly = true;
          break;
        case 'jump_lm':
          if (!this.landmark('Wahyu Membangun')) this.money(200000);
          break;
        case 'umkm':
          this.money(Math.max(1, Math.min(4, this.holdings().length)) * 85000);
          break;
        case 'jail':
          if (p.free) {
            p.free--;
            this.event('notice', 'Surat Jalan dipakai');
          } else return this.isolate();
      }
      this.finish();
    }
    tax(n, fromCard = false) {
      const p = this.p;
      if (p.hero === 'kunti' || (!fromCard && p.hero === 'nyai' && this.rng() < 0.32)) {
        this.power(D.hero[p.hero].skill, 'Bebas pajak');
        return this.finish();
      }
      if (p.shield) {
        p.shield = false;
        this.power('Perisai', 'Pajak ditangkis');
        return this.finish();
      }
      if (p.hero === 'malin') {
        n = k(n * 0.25);
        this.power('Kutukan Batu', 'Potongan pajak 75%');
      }
      this.charge(n, null);
    }
    payRent(t) {
      const p = this.p,
        o = this.players[t.owner];
      if (t.type === 'city' && t.level < 3 && this.proc('kujang', o)) {
        t.level++;
        this.power('Kujang Sakti', t.name + ' naik tingkat', o);
      }
      let rent = this.rent(t);
      if (p.protection || p.shield) {
        const passive = p.protection;
        if (passive) p.protection = false;
        else p.shield = false;
        this.power(passive ? 'Tarian Pelindung' : 'Perisai', 'Bebas sewa');
        rent = 0;
      } else if (p.rescues < 2 && this.proc('selendang')) {
        p.rescues++;
        p.fly = true;
        this.power('Selendang Sutra', 'Bebas sewa dan siap terbang');
        return this.finish();
      } else if (rent >= 200000 && this.proc('barong')) {
        rent = k(rent / 2);
        this.power('Topeng Barong', 'Diskon sewa 50%');
      }
      this.charge(rent, t.owner);
    }
    charge(amount, to) {
      const p = this.p,
        t = this.tile;
      if (amount > p.cash) {
        const assets = this.holdings(),
          max = p.cash + assets.reduce((a, t) => a + this.sellValue(t), 0);
        if (max >= amount) {
          this.phase = 'sell';
          this.debt = { amount, to };
          return;
        }
        if (to != null) this.players[to].cash += max;
        assets.forEach((x) => (this.tiles[x.id] = baseTile(D.tiles[x.id])));
        p.cash = 0;
        p.out = true;
        this.outs.push(p.id);
        this.event('notice', p.name + ' bangkrut');
        return this.finish();
      }
      if (amount) this.money(-amount, p, to == null ? 'Pajak' : 'Sewa ke ' + this.players[to].name);
      if (to != null) {
        this.players[to].cash += amount;
        if (t.level < 3 && t.type === 'city' && this.takeover(t) <= p.cash) {
          this.phase = 'take';
          return;
        }
      }
      this.finish();
    }
    victory() {
      const alive = this.players.filter((p) => !p.out);
      if (alive.length === 1) return this.end(alive[0], 'Semua lawan bangkrut');
      for (const p of alive) {
        if (this.islands(p.id) === 3) return this.end(p, 'Tiga pulau wisata');
        if (Object.keys(D.groups).filter((g) => g !== 'wisata' && this.mono(p.id, g)).length >= 3)
          return this.end(p, 'Tiga wilayah lengkap');
        if (
          [0, 1, 2, 3].some((s) =>
            this.tiles.filter((t) => t.cost && t.side === s).every((t) => t.owner === p.id),
          )
        )
          return this.end(p, 'Satu sisi papan lengkap');
      }
      return false;
    }
    end(winner, reason) {
      this.result = {
        reason,
        ranking: [
          ...this.players
            .filter((p) => !p.out)
            .sort((a, b) =>
              a === winner
                ? -1
                : b === winner
                  ? 1
                  : this.score(b) - this.score(a) ||
                    b.cash - a.cash ||
                    this.order.indexOf(a.id) - this.order.indexOf(b.id),
            )
            .map((p) => p.id),
          ...[...this.outs].reverse(),
        ],
      };
      this.phase = 'end';
      return true;
    }
    finish() {
      if (this.victory()) return;
      const p = this.p;
      if (p.streak && !p.jail && !p.fly && !p.out) {
        this.event('notice', 'Dadu kembar! Lempar lagi');
        this.phase = 'roll';
        return;
      }
      p.streak = 0;
      p.cooldown = Math.max(0, p.cooldown - 1);
      let i = this.order.indexOf(p.id);
      do {
        i = (i + 1) % this.order.length;
        if (i === 0) {
          if (this.round >= this.limit)
            return this.end(null, 'Nilai aset tertinggi setelah ' + this.limit + ' ronde');
          this.round++;
        }
        this.active = this.order[i];
      } while (this.p.out);
      this.begin();
    }
    // Bot menggunakan aksi legal yang sama, dan menyisakan kas untuk membayar sewa.
    auto() {
      const p = this.p;
      const best = (arr) => arr.sort((a, b) => this.priority(b) - this.priority(a))[0];
      switch (this.phase) {
        case 'deal':
          return [
            'card',
            D.randomItem(
              this.deck.flatMap((v, i) => (v ? [i] : [])),
              this.rng,
            ),
          ];
        case 'roll':
          if (this.dragon && p.lastDragon !== this.round) return ['dragon'];
          if (!p.jail && !p.shield && !p.tide && !p.target && !p.cooldown && this.rng() < 0.61)
            return ['power'];
          return ['roll', { zone: -1, oe: null }];
        case 'build': {
          const b = this.builds()
            .filter((x) => x.cost <= p.cash - (this.tile.type === 'tourism' ? 0 : 170000))
            .at(-1);
          return b ? ['build', b.lv] : ['skip'];
        }
        case 'take':
          return [p.cash - this.takeover(this.tile) >= 250000 ? 'take' : 'skip'];
        case 'aim': {
          const steps = Array.from({ length: 11 }, (_, i) => this.tiles[(p.pos + i + 2) % 28]);
          return ['target', (best(steps).id - p.pos + 28) % 28];
        }
        case 'festival':
          return ['tile', this.holdings().sort((a, b) => this.rent(b, null) - this.rent(a, null))[0].id];
        case 'flight':
          return ['tile', best(this.targets().map((i) => this.tiles[i])).id];
        case 'jail':
          return ['jail', p.free ? 'free' : p.cash >= 350000 ? 'pay' : 'roll'];
        case 'fate':
          return ['fate'];
        case 'sell': {
          let cash = p.cash;
          const ids = [];
          for (const t of this.holdings().sort((a, b) => this.worth(a) - this.worth(b))) {
            if (cash >= this.debt.amount) break;
            cash += this.sellValue(t);
            ids.push(t.id);
          }
          return ['sell', ids];
        }
      }
    }
    priority(t) {
      if (t.kind === 'jail' || t.type === 'tax') return -1;
      if (!t.cost) return t.kind === 'travel' ? 6 : 1;
      if (t.owner === this.active) return t.level < 3 ? 3 : 1;
      if (t.owner !== null) return -this.rent(t);
      if (t.cost > this.p.cash) return 0;
      if (t.type === 'tourism') return 8 + this.islands(this.active);
      return 3 + t.cost / 400000 + this.holdings().filter((x) => x.group === t.group).length;
    }
  }
  return { Game, skill, lvName, ranges, rp, pair };
})(typeof module !== 'undefined' ? require('./data.js') : Data);
if (typeof module !== 'undefined') module.exports = Engine;
