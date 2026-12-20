// Papan dalam satuan petak. Proyeksi perspektif yang sama dipakai oleh mesh,
// label, area sentuh, serta lintasan pion. Canvas digambar hanya saat berubah.
const Table3D = (() => {
  let canvas,
    ctx,
    stage,
    observer,
    frame,
    yaw,
    scale,
    originX,
    originY,
    width,
    height,
    points = [];
  let sin, cos, tilt, lift, depthScale;
  const distance = 32;
  function project(x, z, h = 0) {
    const depth = (x * sin + z * cos) * depthScale;
    const ratio = distance / (distance - depth * lift - h * tilt);
    return {
      x: originX + (x * cos - z * sin) * ratio * scale,
      y: originY + (depth * tilt - h * lift) * ratio * scale,
      depth,
      ratio,
    };
  }
  function square(x, z, r, h, cut = 0) {
    const p = (i, j) => project(x + i, z + j, h),
      q = r - cut;
    if (!cut) return [p(-r, -r), p(r, -r), p(r, r), p(-r, r)];
    return [p(-q, -r), p(q, -r), p(r, -q), p(r, q), p(q, r), p(-q, r), p(-r, q), p(-r, -q)];
  }
  function path(a) {
    ctx.moveTo(a[0].x, a[0].y);
    for (const p of a.slice(1)) ctx.lineTo(p.x, p.y);
    ctx.closePath();
  }
  function face(a, fill, stroke, line = 1, hole = null) {
    ctx.beginPath();
    path(a);
    if (hole) path(hole);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill('evenodd');
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = line;
      ctx.stroke();
    }
  }
  function gradient(a, ...colors) {
    const ys = a.map((p) => p.y);
    const g = ctx.createLinearGradient(0, Math.min(...ys), 0, Math.max(...ys));
    colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), c));
    return g;
  }
  // Arah sisi di layar menentukan bidang yang menghadap kamera.
  function sides(top, base, col, light, outline) {
    for (let i = 0; i < top.length; i++) {
      const j = (i + 1) % top.length,
        a = top[i],
        b = top[j],
        c = base[j];
      if ((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x) >= 0) continue;
      face([a, b, c, base[i]], b.y > a.y ? light : col, outline || col, 0.55);
    }
  }
  function camera() {
    const rect = stage.getBoundingClientRect();
    width = rect.width;
    height = rect.height;
    if (!width || !height) return false;
    const dpr = Math.min(2, devicePixelRatio || 1);
    if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.lineJoin = 'round';
    const portrait = width < 555 && height > width * 0.82;
    const angle = yaw - (portrait ? 0.5 : 0);
    cos = Math.cos(angle);
    sin = Math.sin(angle);
    depthScale = portrait ? Math.max(1, Math.min(1.69, (1.16 * height) / width)) : 1;
    // Layar tegak lebih curam agar jalur belakang tetap dapat disentuh.
    tilt = portrait ? 0.72 : Math.min(0.78, Math.max(0.32, (height / width) * 1.01 - 0.06));
    lift = Math.sqrt(1 - tilt * tilt);
    scale = 1;
    originX = originY = 0;
    const ext = square(0, 0, 4.13, -0.47).concat(square(0, 0, 4.13, 0.07));
    const ys = ext.map((p) => p.y),
      xs = ext.map((p) => p.x);
    const l = Math.min(...xs),
      t = Math.min(...ys),
      r = Math.max(...xs),
      b = Math.max(...ys);
    scale = Math.min((width * 0.985) / (r - l), (height * 0.987) / (b - t));
    originX = (width - (l + r) * scale) * 0.5;
    originY = (height - (t + b) * scale) * 0.5;
    return true;
  }
  function slab() {
    const corners = square(0, 0, 3.04, -0.075);
    const xs = corners.map((p) => p.x),
      ys = corners.map((p) => p.y);
    const l = Math.min(...xs),
      t = Math.min(...ys),
      w = Math.max(...xs) - l,
      h = Math.max(...ys) - t;
    Object.assign($('.sea', stage).style, {
      left: l + 'px',
      top: t + 'px',
      width: w + 'px',
      height: h + 'px',
      clipPath:
        'polygon(' +
        corners.map((p) => ((p.x - l) / w) * 100 + '% ' + ((p.y - t) / h) * 100 + '%').join(',') +
        ')',
    });
    const rim = (y, r = 4.1) => square(0, 0, r, y, 0.14);
    const base = rim(-0.44);
    ctx.save();
    ctx.shadowColor = '#02101bde';
    ctx.shadowBlur = scale * 0.21;
    ctx.shadowOffsetY = scale * 0.12;
    face(base, '#120711b0', null, 0, square(0, 0, 3.3, -0.44));
    ctx.restore();
    for (const [a, b, c, d, r] of [
      [-0.37, -0.45, '#522110', '#41180b', 4.09],
      [-0.33, -0.37, '#fac25f', '#c27728', 4.1],
      [-0.17, -0.33, '#9c4420', '#753018', 4.08],
      [-0.14, -0.17, '#ffbd5a', '#f3972a', 4.1],
      [-0.08, -0.14, '#643019', '#421304', 4.11],
      [-0.045, -0.08, '#ffd786', '#c68031', 4.12],
    ])
      sides(rim(a, r), rim(b, r), c, d);
    for (let side = 0; side < 4; side++) {
      const a = (side * Math.PI) / 2,
        u = Math.cos(a),
        v = Math.sin(a);
      const p = (s, y) => project(4.086 * u - s * v, 4.086 * v + s * u, y);
      if (p(1, 0).x > p(0, 0).x) continue;
      for (let j = -15; j <= 15; j++) {
        const s = j / 4;
        face(
          [p(s - 0.1, -0.25), p(s, -0.19), p(s + 0.1, -0.25), p(s, -0.31)],
          j % 2 ? '#e28b40' : '#743111',
          '#ffc473',
          0.55,
        );
      }
    }
    face(rim(-0.045, 4.12), '#8d461d', '#ffde86', 1.2, square(0, 0, 2.96, -0.045));
    face(rim(-0.043, 4.05), '#793411', '#ffd588', 0.9, square(0, 0, 3, -0.043));
  }
  const glazes = {
    chance: ['#dcc1ff', '#8e54d4'],
    market: ['#fffda2', '#f0a531'],
    tax: ['#ffe79b', '#ff9048'],
    start: ['#d1ffa0', '#4dc69b'],
    tourism: ['#ceffe8', '#5adfbc'],
    travel: ['#e4fcff', '#5ccce4'],
    festival: ['#ffecac', '#fb983a'],
    jail: ['#ffdcb1', '#ff8573'],
  };
  function paintTile(o) {
    const { t, x, z, h, el, size } = o;
    const owned = t.owner !== null;
    const roof = square(x, z, 0.488, h, 0.055);
    sides(roof, square(x, z, 0.488, -0.042, 0.055), '#a24e1b', '#d48737', '#7e3318');
    const [hi, low] = glazes[t.kind || t.type] || ['#fffbe4', '#f4c585'];
    const fill = owned ? colors[t.owner] : low;
    const lit = el.classList.contains('eligible') || el.classList.contains('here');
    face(roof, gradient(roof, hi, owned ? fill + 'ff' : low), lit ? '#fcff9d' : '#fff0b1', lit ? 3 : 1);
    face(square(x, z, 0.448, h + 0.003, 0.045), null, owned ? '#ffffffaa' : '#9f5a243d', 0.8);
    if (t.group) {
      const side = t.side;
      const strip = (i, a) => project(x + [i, -a, -i, a][side], z + [a, i, -a, -i][side], h + 0.006);
      face(
        [strip(-0.42, 0.3), strip(0.42, 0.3), strip(0.42, 0.45), strip(-0.42, 0.45)],
        Data.groups[t.group],
        '#fff9',
        0.8,
      );
    }
    if (owned && t.level < 3) {
      // Rumah panggung, atap bersusun, dan bubungan emas di lokasi pemilik.
      const offset = Math.sign(x * cos - z * sin) * 0.09;
      const a = x - sin * 0.11 + offset * cos,
        b = z - cos * 0.11 - offset * sin;
      face(square(a + 0.04, b + 0.045, 0.225, h + 0.01), '#53251c66');
      const col = colors[t.owner];
      for (let j = 0; j <= t.level; j++) {
        const r = 0.166 - j * 0.016,
          y = h + j * 0.116;
        const top = square(a, b, r, y + 0.096);
        sides(top, square(a, b, r, y + 0.015), '#fff2af', '#d59248', '#723914');
        // Jendela pada sisi yang menghadap kamera.
        for (const sign of [-1, 1]) {
          const edge = Math.sign(sin) * r,
            other = Math.sign(cos) * r;
          for (const onX of [false, true]) {
            const at = (u, e) => project(a + (onX ? edge : u * r), b + (onX ? u * r : other), y + e);
            face(
              [at(sign * 0.25, 0.022), at(sign * 0.7, 0.022), at(sign * 0.7, 0.083), at(sign * 0.25, 0.083)],
              '#642e21',
              '#ecc487',
              0.55,
            );
          }
        }
        const peak = square(a, b, r * 0.35, y + 0.17);
        const eaves = square(a, b, r + 0.061, y + 0.096);
        sides(eaves, square(a, b, r + 0.061, y + 0.08), '#723717', '#43150d');
        sides(peak, eaves, col, '#812621', '#5c2a12');
        face(eaves, null, '#ffd269', 0.75);
        face(peak, '#ffdb63', '#fff0b3', 0.7);
      }
    }
    const c = project(x, z, h);
    const narrow = width < 555;
    const font = narrow
      ? Math.max(7.5, size * 0.217)
      : Math.max(7, Math.min(19, size * 0.17, size * tilt * 0.41));
    const compact = {
      Palembang: 'Plmbg',
      Balikpapan: 'Bpn',
      Banyuwangi: 'Bwi',
      Makassar: 'Mks',
      Surabaya: 'Sby',
      'GILI TERASING': 'Gili',
      PELABUHAN: 'Dermaga',
      'Pantai Kuta': 'Kuta',
      'Raja Ampat': 'R. Ampat',
      Rangkasbitung: 'Rngks',
      'P. Komodo': 'Komodo',
      'Pajak Kota': 'Pajak',
    };
    const name = t.type === 'market' ? 'Pasar' : labelTile(t);
    const label = el.querySelector('strong');
    const value = narrow ? compact[t.name] || name : name;
    if (label.textContent !== value) label.textContent = value;
    if (owned) {
      const tag = $('#land' + t.id, stage);
      const lm = $('#monument' + t.id, stage);
      const offset = size * tilt;
      if (tag) {
        const strong = tag.querySelector('strong');
        if (strong.textContent !== value) strong.textContent = value;
        Object.assign(tag.style, {
          left: c.x + 'px',
          top: c.y + offset * 0.235 + 'px',
          fontSize:
            Math.min(font * (narrow ? 0.98 : 0.84), (size * 0.94) / Math.max(4, value.length * 0.58)) + 'px',
        });
      }
      if (lm)
        Object.assign(lm.style, {
          left: c.x + 'px',
          top: c.y + offset * 0.07 + 'px',
          width: size * 0.9 + 'px',
          height: size * 0.83 + 'px',
        });
    }
    const polygon = roof
      .map((p) => p.x - c.x + size * 1.25 + 'px ' + (p.y - c.y + size * tilt * 1.25) + 'px')
      .join(',');
    Object.assign(el.style, {
      left: c.x + 'px',
      top: c.y + 'px',
      width: size * 2.5 + 'px',
      height: size * tilt * 2.5 + 'px',
      fontSize: font + 'px',
      clipPath: 'polygon(' + polygon + ')',
    });
    el.style.setProperty('--edge', size + 'px');
    el.style.setProperty('--tall', size * tilt + 'px');
    points[t.id] = { left: (c.x / width) * 100, top: ((c.y + size * tilt * 0.1) / height) * 100, size };
  }
  function paint() {
    if (!canvas || !game || !camera()) return;
    const labels = $('#tiles', stage).children;
    if (!labels.length) return;
    slab();
    points = [];
    game.tiles
      .map((t) => {
        const x = t.c - 4.5,
          z = t.r - 4.5;
        const p = project(x, z);
        return { t, x, z, el: labels[t.id], h: t.kind ? 0.105 : 0.06, depth: p.depth, size: scale * p.ratio };
      })
      .sort((a, b) => a.depth - b.depth)
      .forEach(paintTile);
    syncPawns();
  }
  function syncPawns() {
    for (const p of game.players) {
      const node = $('#pawn' + p.id, stage);
      if (!node || node.classList.contains('moving')) continue;
      Object.assign(node.style, position(p));
    }
  }
  function position(player, tile = player.pos, solo = false) {
    const a = points[tile];
    if (!a) return {};
    const group = solo ? [player] : game.players.filter((p) => !p.out && p.pos === tile);
    const landmark = game.tiles[tile].level === 3;
    const dx =
      (landmark ? a.size * 0.25 : 0) +
      (group.indexOf(player) - (group.length - 1) * 0.5) * a.size * Math.min(0.52, 1.63 / group.length);
    return {
      left: a.left + (dx / width) * 100 + '%',
      top: a.top - (game.tiles[tile].owner != null ? ((a.size * 0.18) / height) * 100 : 0) + '%',
      width: a.size * 0.86 * (group.length > 1 ? 0.73 : landmark ? 0.78 : 1) + 'px',
      height: a.size * 0.87 * (group.length > 1 ? 0.73 : landmark ? 0.78 : 1) + 'px',
    };
  }
  function unmount() {
    observer?.disconnect();
    cancelAnimationFrame(frame);
    frame = 0;
    canvas = ctx = observer = stage = null;
    points = [];
  }
  function mount() {
    unmount();
    canvas = $('#wood');
    ctx = canvas.getContext('2d');
    stage = $('.stage');
    yaw = Math.PI / 4;
    observer = new ResizeObserver(paint);
    observer.observe(stage);
  }
  function rotate() {
    if (!canvas || busy || frame) return;
    const from = yaw,
      start = performance.now();
    const step = (now) => {
      const t = P.reduced ? 1 : Math.min(1, Math.max(0, (now - start) / 620));
      yaw = from + Math.PI * 0.5 * t * t * (3 - 2 * t);
      paint();
      frame = t === 1 ? 0 : requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  }
  return { mount, unmount, rotate, paint, position, syncPawns };
})();
