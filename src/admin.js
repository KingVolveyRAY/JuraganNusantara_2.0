'use strict';
// Panel ini hanya menampilkan data. Saldo dan koleksi berubah setelah server mengonfirmasi.
const AdminPanel = (() => {
  const balances = [
    ['coins', 'Koin', 'coins', 10000],
    ['gems', 'Berlian', 'gems', 500],
    ['xp', 'XP pemain', 'bolt', 500],
  ];
  const fields = [
    ['Karakter', Data.characters, (id) => P.ownedChars[id]],
    ['Jimat', Data.pendants, (id) => P.pendants[id]],
    ['Dadu', Data.dice, (id) => P.ownedDice.includes(id)],
    ['Peta', Data.maps, (id) => P.ownedMaps[id]],
  ];
  function render() {
    const pass = Progress.passStatus(P);
    const counts = fields.map(([name, items, has]) => [
      name,
      items.filter((item) => has(item.id)).length,
      items.length,
    ]);
    const complete = counts.every(([, n, total]) => n === total);
    const maxed =
      complete && fields.slice(0, 2).every(([, items, level]) => items.every((item) => level(item.id) === 3));
    const inputs = balances
      .map(([id, label, pic, initial]) => {
        const remaining = Math.max(0, Progress.balanceLimit - P[id]);
        return (
          '<div class="grantRow"><label for="grant-' +
          id +
          '">' +
          img(pic) +
          '<span>' +
          label +
          '<strong>' +
          fmt(P[id]) +
          '</strong></span></label>' +
          '<input class="text" inputmode="numeric" type="number" step="1" min="1" required id="grant-' +
          id +
          '" aria-label="Jumlah tambahan ' +
          label +
          '" max="' +
          remaining +
          '" value="' +
          Math.min(initial, remaining) +
          '"' +
          (!remaining ? ' disabled' : '') +
          '>' +
          action('league:admin-' + id, 'Tambah', 'btn', 'Tambah ' + label, !remaining) +
          '</div>'
        );
      })
      .join('');
    const summary = counts
      .map(([name, n, total]) => '<div><b>' + n + '/' + total + '</b>' + name + '</div>')
      .join('');
    pop(
      'admin',
      'Panel Admin',
      '<fieldset id="testTools"><div class="testOwner">' +
        img('mahkota') +
        '<span><strong>' +
        esc(P.playerName) +
        '</strong>Perubahan disimpan ke akun ini saja.</span></div>' +
        '<div class="grantList">' +
        inputs +
        '</div>' +
        '<div class="testSet"><div class="stats">' +
        summary +
        '</div>' +
        btn(
          'league:admin-unlock',
          complete ? 'Koleksi lengkap' : 'Buka semua koleksi',
          'gold full',
          complete,
        ) +
        '<p>Termasuk UR dan EX di luar event. Level yang sudah diperoleh tetap tersimpan.</p>' +
        btn(
          'league:admin-max',
          maxed ? 'Karakter dan jimat sudah maksimal' : 'Maksimalkan karakter dan jimat',
          'full',
          maxed || !complete,
        ) +
        '</div>' +
        '<div class="testPass">' +
        img('kompas') +
        '<span>Pass Bulanan <strong>Lv. ' +
        pass.level +
        ' / 100</strong></span>' +
        btn('league:admin-pass', pass.level === 100 ? 'Maksimal' : 'Ke Lv. 100', '', pass.level === 100) +
        '</div>' +
        '<p class="hint">Ambil hadiah di Pass Bulanan. Poin Ranked tetap mengikuti hasil duel.</p></fieldset>',
      'testPanel',
    );
  }
  function request(op) {
    if (!balances.some(([id]) => id === op)) return { op };
    const input = $('#grant-' + op);
    if (!input || input.disabled || !input.reportValidity()) return null;
    return { op, amount: input.valueAsNumber };
  }
  function message({ op, amount }) {
    const label = balances.find(([id]) => op === id)?.[1];
    if (label) return '+' + fmt(amount) + ' ' + (op === 'xp' ? label : label.toLowerCase()) + ' tersimpan';
    return {
      unlock: 'Semua koleksi terbuka',
      max: 'Karakter bintang 3 dan jimat level 3',
      pass: 'Pass mencapai level 100',
    }[op];
  }
  return { render, request, message };
})();
