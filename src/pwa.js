'use strict';
const mobileApp = (() => {
  if (window.PACK || !isSecureContext || location.protocol === 'file:') return null;
  let promptEvent;
  let installed = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  const apple =
    /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let offline = false;
  let failed = !('serviceWorker' in navigator);
  function update() {
    const status = document.getElementById('offlineStatus');
    if (status)
      status.textContent = offline
        ? 'Solo dan lokal siap dimainkan tanpa internet.'
        : 'Hubungkan ke internet untuk menyiapkan mode luring.';
  }
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker
      .register('/sw.js', { updateViaCache: 'none' })
      .then(() => navigator.serviceWorker.ready)
      .then(() => {
        offline = true;
        update();
      })
      .catch(() => {
        failed = true;
        update();
      });
  }
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    promptEvent = e;
  });
  window.addEventListener('appinstalled', () => {
    installed = true;
    promptEvent = null;
    if (panel.dataset.page === 'prefs') prefs();
    toast('Juragan Nusantara terpasang!');
  });
  return {
    settings() {
      return (
        (installed ? '' : btn('install', icon('home') + ' Pasang game', 'full')) +
        '<p id="offlineStatus" class="hint">' +
        (offline
          ? 'Solo dan lokal siap dimainkan tanpa internet.'
          : failed
            ? 'Mode luring belum tersedia di peramban ini.'
            : 'Menyiapkan mode luring…') +
        '</p>'
      );
    },
    async install() {
      if (promptEvent) {
        const event = promptEvent;
        promptEvent = null;
        try {
          await event.prompt();
          await event.userChoice;
          return;
        } catch {
          /* Instruksi manual untuk peramban tanpa dialog pemasangan. */
        }
      }
      const steps = apple
        ? 'Buka game di <b>Safari</b>, ketuk <b>Bagikan</b>, lalu pilih <b>Tambah ke Layar Utama</b>. Aktifkan <b>Buka sebagai App</b> jika tersedia, lalu ketuk <b>Tambah</b>.'
        : 'Di Chrome atau Edge, buka menu peramban. Pilih <b>Instal aplikasi</b> atau <b>Tambahkan ke layar utama</b>. Jika opsinya belum muncul, buka tautan game langsung di peramban tersebut.';
      pop(
        'install',
        'Pasang game',
        '<p>' +
          steps +
          '</p><p>Setelah game terpasang, buka sekali dengan internet sampai mode luring siap. Ruang online tetap memerlukan koneksi.</p>' +
          btn('prefs', 'Kembali', 'gold full'),
        'compact',
      );
    },
  };
})();
