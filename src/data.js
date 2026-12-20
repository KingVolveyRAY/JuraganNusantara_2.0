// Katalog dan ekonomi diadaptasi dari Juragan Nusantara 3D, Edisi Pusaka.
const Data = (() => {
  const STARTING_CASH = 1500000;
  const START_SALARY = 300000;
  const JAIL_BAIL = 150000;
  const GROUP_COLORS = {
    sumatera: { hex: '#b45309', name: 'Sumatera' },
    jabar: { hex: '#0e7490', name: 'Banten & Jabar' },
    diy: { hex: '#be185d', name: 'Jateng & DIY' },
    jatim: { hex: '#c2410c', name: 'Jawa Timur' },
    sulkal: { hex: '#991b1b', name: 'Sulawesi & Kal' },
    ntm: { hex: '#047857', name: 'NTB & Maluku' },
    ibukota: { hex: '#a16207', name: 'Ibukota & Bali' },
    wisata: { hex: '#0f766e', name: 'Pulau Wisata' },
  };
  const PENDANTS = [
    {
      id: 'talawang',
      name: 'Talawang Borneo',
      rar: 'UR',
      vals: [0.2, 0.26, 0.32],
      desc: (lv) => 'Sewa yang dibayar turun ' + [20, 26, 32][lv - 1] + '%.',
    },
    {
      id: 'cangkang',
      name: 'Cangkang Surya',
      rar: 'EX',
      vals: [45000, 60000, 75000],
      desc: (lv) => 'Setiap pembangunan menghasilkan ' + [45, 60, 75][lv - 1] + ' ribu.',
    },
    {
      id: 'sisik',
      name: 'Mustika Basuki',
      rar: 'EX',
      vals: [10000, 14000, 18000],
      desc: (lv) => 'Terima ' + [10, 14, 18][lv - 1] + ' ribu per langkah hasil dadu.',
    },
    {
      id: 'payung',
      name: 'Payung Agung',
      icon: '☂️',
      rar: 'R',
      weight: 24,
      vals: [0.35, 0.5, 0.65],
      desc: (lv) => `${[35, 50, 65][lv - 1]}% langsung bebas dari Gili Terasing tanpa denda.`,
    },
    {
      id: 'akik',
      name: 'Batu Akik Sultan',
      icon: '💍',
      rar: 'R',
      weight: 22,
      vals: [0.15, 0.22, 0.3],
      bonus: [70000, 100000, 140000],
      desc: (lv) =>
        `Diskon akuisisi ${[15, 22, 30][lv - 1]}% & bonus lewat Mulai +${[70, 100, 140][lv - 1]}rb.`,
    },
    {
      id: 'keris',
      name: 'Keris Sakti',
      icon: '🗡️',
      rar: 'SR',
      weight: 16,
      vals: [0.18, 0.26, 0.36],
      desc: (lv) => `${[18, 26, 36][lv - 1]}% ubah selisih dadu ±1 menjadi DOUBLE.`,
    },
    {
      id: 'gamelan',
      name: 'Gamelan Emas',
      icon: '🥁',
      rar: 'SR',
      weight: 13,
      vals: [0.25, 0.35, 0.45],
      desc: (lv) => `${[25, 35, 45][lv - 1]}% picu Festival ×2 otomatis saat bangun/upgrade.`,
    },
    {
      id: 'kujang',
      name: 'Kujang Sakti',
      icon: '⚔️',
      rar: 'SR',
      weight: 10,
      vals: [0.28, 0.4, 0.52],
      desc: (lv) => `${[28, 40, 52][lv - 1]}% saat lawan mendarat di kotamu, upgrade +1 level gratis!`,
    },
    {
      id: 'barong',
      name: 'Topeng Barong',
      icon: '👺',
      rar: 'SSR',
      weight: 6,
      vals: [0.28, 0.38, 0.48],
      desc: (lv) => `${[28, 38, 48][lv - 1]}% potong sewa 50% (≥200rb) atau tangkis kartu negatif.`,
    },
    {
      id: 'selendang',
      name: 'Selendang Sutra',
      icon: '🧣',
      rar: 'SSR',
      weight: 5,
      vals: [0.22, 0.32, 0.42],
      desc: (lv) => `${[22, 32, 42][lv - 1]}% bebas sewa & langsung siap terbang (maks 2×/match).`,
    },
    {
      id: 'cincin_garuda',
      name: 'Cincin Garuda',
      icon: '🪽',
      rar: 'SSR',
      weight: 4,
      vals: [0.26, 0.36, 0.48],
      desc: (lv) =>
        `LONCAT LANDMARK: Saat dapat Double / upgrade kota, ${[26, 36, 48][lv - 1]}% loncat ke kotamu & langsung bangun Landmark!`,
    },
  ];

  for (const [id, name, rar, vals, prefix, unit] of [
    ['gunungan', 'Gunungan Emas', 'UR', [80000, 110000, 140000], 'Tambahan gaji ', ' rb'],
    ['kipas', 'Kipas Legong', 'UR', [0.1, 0.14, 0.18], 'Hemat biaya bangun ', '%'],
    ['gong', 'Gong Agung', 'UR', [65000, 85000, 105000], 'Bonus dadu kembar ', ' rb'],
    ['hudoq', 'Topeng Hudoq', 'UR', [0.45, 0.6, 0.75], 'Potongan pajak ', '%'],
    ['kompas', 'Kompas Bahari', 'UR', [0.15, 0.2, 0.25], 'Diskon ambil alih ', '%'],
    ['padi', 'Padi Sri', 'EX', [28000, 37000, 46000], 'Tambahan gaji per properti ', ' rb'],
    ['mahkota', 'Mahkota Blorong', 'EX', [0.18, 0.23, 0.28], 'Pendapatan sewa naik ', '%'],
    ['cakar', 'Cakar Antaboga', 'EX', [90000, 120000, 150000], 'Tambahan harta naga ', ' rb'],
    ['teratai', 'Teratai Giok', 'EX', [60000, 80000, 100000], 'Bonus setiap kartu Takdir ', ' rb'],
    [
      'mutiara',
      'Mutiara Laut',
      'EX',
      [70000, 95000, 120000],
      'Bonus saat membeli atau meningkatkan properti ',
      ' rb',
    ],
  ])
    PENDANTS.push({
      id,
      name,
      rar,
      vals,
      desc: (lv) => prefix + Math.round(vals[lv - 1] * (unit === '%' ? 100 : 0.001)) + unit + '.',
    });
  const DICE_SKINS = [
    {
      id: 'jati',
      name: 'Kayu Jati',
      rar: 'BASE',
      emoji: '🪵',
      baseHex: '#d6bfa2',
      pipHex: '#2c1a0e',
      rimHex: '#6b4226',
      burst: 0xfbbf24,
      buyCoins: 0,
      buyGems: 0,
      perk: 'Dadu klasik dengan percikan cahaya kayu jati.',
    },
    {
      id: 'mendung',
      name: 'Mega Mendung',
      rar: 'R',
      emoji: '☁️',
      baseHex: '#dbeafe',
      pipHex: '#1e3a8a',
      rimHex: '#0284c7',
      burst: 0x38bdf8,
      buyCoins: 900,
      buyGems: 20,
      perk: 'Bidikan lebih akurat 8 poin persentase. Dadu memancarkan kilau biru.',
    },
    {
      id: 'zamrud',
      name: 'Zamrud Segara',
      rar: 'SR',
      emoji: '🌊',
      baseHex: '#ccfbf1',
      pipHex: '#064e3b',
      rimHex: '#0d9488',
      burst: 0x2dd4bf,
      buyCoins: 1800,
      buyGems: 38,
      perk: 'Saat memilih Genap, peluang 12% mengubah hasil berbeda menjadi kembar.',
    },
    {
      id: 'majapahit',
      name: 'Emas Majapahit',
      rar: 'SSR',
      emoji: '👑',
      baseHex: '#fef3c7',
      pipHex: '#92400e',
      rimHex: '#d97706',
      burst: 0xfde047,
      buyCoins: 2900,
      buyGems: 55,
      perk: 'Akurasi bidikan naik 14 poin persentase. Bonus 50 ribu saat kembar.',
    },
    {
      id: 'pusaka',
      name: 'Keris Pusaka',
      rar: 'SSR',
      emoji: '🔥',
      baseHex: '#3b1f47',
      pipHex: '#fde047',
      rimHex: '#c084fc',
      burst: 0xc084fc,
      buyCoins: 4200,
      buyGems: 85,
      perk: 'Akurasi bidikan naik 10 poin persentase. Saat bebas, peluang 18% mendapat satu langkah tambahan.',
    },
  ];

  DICE_SKINS.push(
    {
      id: 'macan',
      name: 'Macan Kerinci',
      rar: 'UR',
      baseHex: '#ffb324',
      pipHex: '#4b1711',
      rimHex: '#ca580e',
      perk: 'Bidikan lebih akurat 18 poin persentase. Hasil kembar memberi 90 ribu.',
    },
    {
      id: 'komodo',
      name: 'Komodo Giok',
      rar: 'UR',
      baseHex: '#11a466',
      pipHex: '#ffdc71',
      rimHex: '#075942',
      perk: 'Setiap lemparan dengan jumlah minimal 8 memberi 65 ribu.',
    },
    {
      id: 'singa',
      name: 'Barong Surya',
      rar: 'UR',
      baseHex: '#fff3dd',
      pipHex: '#e32220',
      rimHex: '#d73517',
      perk: 'Dadu ganjil memberi 50 ribu. Bidikan lebih akurat 12 poin persentase.',
    },
  );

  for (const [id, name, rar, baseHex, rimHex, amount, trigger, condition] of [
    ['rangkong', 'Rangkong Borneo', 'UR', '#45343f', '#ffb832', 65000, 'high', 'Minimal 8 langkah'],
    ['badak', 'Badak Jawa', 'UR', '#36528e', '#81ccff', 60000, 'even', 'Jumlah genap'],
    ['pesut', 'Pesut Mahakam', 'UR', '#0e999f', '#66fff2', 90000, 'low', 'Maksimal 5 langkah'],
    ['orangutan', 'Orangutan Leuser', 'UR', '#bc4013', '#ffac20', 165000, 'pair', 'Dadu kembar'],
    ['belawa', 'Kura Belawa', 'UR', '#117855', '#9beb48', 60000, 'odd', 'Jumlah ganjil'],
    ['rajawali', 'Garuda Kencana', 'EX', '#b51425', '#ffe458', 92000, 'high', 'Minimal 8 langkah'],
    ['nagaapi', 'Naga Bara', 'EX', '#730d3a', '#ff3775', 240000, 'pair', 'Dadu kembar'],
    ['merak', 'Merak Kahyangan', 'EX', '#123588', '#31f5d1', 95000, 'seven', 'Jumlah 6, 7 atau 8'],
  ])
    DICE_SKINS.push({
      id,
      name,
      rar,
      baseHex,
      rimHex,
      pipHex: '#fff3b6',
      amount,
      trigger,
      perk: condition + ' memberi bonus ' + amount / 1000 + ' ribu.',
    });
  const RAW_TILES = [
    {
      id: 0,
      r: 8,
      c: 8,
      side: -1,
      type: 'corner',
      kind: 'start',
      name: 'MULAI',
      short: 'GAJI +300rb',
      icon: '🏁',
      lm: 'start',
    },
    {
      id: 1,
      r: 8,
      c: 7,
      side: 0,
      type: 'city',
      group: 'sumatera',
      name: 'Medan',
      cost: 80000,
      lm: 'maimun',
      lmName: 'Istana Maimun',
    },
    {
      id: 2,
      r: 8,
      c: 6,
      side: 0,
      type: 'city',
      group: 'sumatera',
      name: 'Palembang',
      cost: 95000,
      lm: 'ampera',
      lmName: 'Jembatan Ampera',
    },
    { id: 3, r: 8, c: 5, side: 0, type: 'chance', name: 'Takdir', icon: '🎴' },
    {
      id: 4,
      r: 8,
      c: 4,
      side: 0,
      type: 'city',
      group: 'jabar',
      name: 'Rangkasbitung',
      cost: 110000,
      lm: 'leuit',
      lmName: 'Leuit Baduy',
    },
    {
      id: 5,
      r: 8,
      c: 3,
      side: 0,
      type: 'tourism',
      group: 'wisata',
      name: 'Pantai Kuta',
      cost: 180000,
      icon: '🏖️',
      lm: 'kuta',
    },
    {
      id: 6,
      r: 8,
      c: 2,
      side: 0,
      type: 'city',
      group: 'jabar',
      name: 'Bandung',
      cost: 135000,
      lm: 'sate',
      lmName: 'Gedung Sate',
    },
    {
      id: 7,
      r: 8,
      c: 1,
      side: -1,
      type: 'corner',
      kind: 'jail',
      name: 'GILI TERASING',
      short: 'KARANTINA',
      icon: '⛓️',
    },
    {
      id: 8,
      r: 7,
      c: 1,
      side: 1,
      type: 'city',
      group: 'jabar',
      name: 'Bogor',
      cost: 145000,
      lm: 'kujang',
      lmName: 'Istana Bogor',
    },
    {
      id: 9,
      r: 6,
      c: 1,
      side: 1,
      type: 'city',
      group: 'diy',
      name: 'Yogyakarta',
      cost: 160000,
      lm: 'borobudur',
      lmName: 'Tugu Yogyakarta',
    },
    { id: 10, r: 5, c: 1, side: 1, type: 'chance', name: 'Takdir', icon: '🎴' },
    {
      id: 11,
      r: 4,
      c: 1,
      side: 1,
      type: 'city',
      group: 'diy',
      name: 'Solo',
      cost: 170000,
      lm: 'keraton',
      lmName: 'Keraton Solo',
    },
    {
      id: 12,
      r: 3,
      c: 1,
      side: 1,
      type: 'city',
      group: 'jatim',
      name: 'Surabaya',
      cost: 190000,
      lm: 'pahlawan',
      lmName: 'Patung Suro dan Boyo',
    },
    {
      id: 13,
      r: 2,
      c: 1,
      side: 1,
      type: 'city',
      group: 'jatim',
      name: 'Malang',
      cost: 200000,
      lm: 'tugumalang',
      lmName: 'Candi Singosari',
    },
    {
      id: 14,
      r: 1,
      c: 1,
      side: -1,
      type: 'corner',
      kind: 'festival',
      name: 'FESTIVAL',
      short: 'SEWA ×2',
      icon: '🎉',
    },
    {
      id: 15,
      r: 1,
      c: 2,
      side: 2,
      type: 'city',
      group: 'jatim',
      name: 'Banyuwangi',
      cost: 215000,
      lm: 'ijen',
      lmName: 'Patung Gandrung',
    },
    {
      id: 16,
      r: 1,
      c: 3,
      side: 2,
      type: 'tourism',
      group: 'wisata',
      name: 'P. Komodo',
      cost: 200000,
      icon: '🦎',
      lm: 'komodo',
    },
    { id: 17, r: 1, c: 4, side: 2, type: 'market', name: 'Pasar Rempah' },
    {
      id: 18,
      r: 1,
      c: 5,
      side: 2,
      type: 'city',
      group: 'sulkal',
      name: 'Makassar',
      cost: 230000,
      lm: 'phinisi',
      lmName: 'Benteng Rotterdam',
    },
    {
      id: 19,
      r: 1,
      c: 6,
      side: 2,
      type: 'city',
      group: 'sulkal',
      name: 'Balikpapan',
      cost: 245000,
      lm: 'ikn',
      lmName: 'Tugu Beruang Madu',
    },
    {
      id: 20,
      r: 1,
      c: 7,
      side: 2,
      type: 'city',
      group: 'ntm',
      name: 'Lombok',
      cost: 265000,
      lm: 'lombok',
      lmName: 'Lumbung Sasak',
    },
    {
      id: 21,
      r: 1,
      c: 8,
      side: -1,
      type: 'corner',
      kind: 'travel',
      name: 'PELABUHAN',
      short: 'TERBANG',
      icon: '⛵',
    },
    {
      id: 22,
      r: 2,
      c: 8,
      side: 3,
      type: 'city',
      group: 'ntm',
      name: 'Ambon',
      cost: 280000,
      lm: 'ambon',
      lmName: 'Gong Perdamaian',
    },
    {
      id: 23,
      r: 3,
      c: 8,
      side: 3,
      type: 'tourism',
      group: 'wisata',
      name: 'Raja Ampat',
      cost: 220000,
      icon: '🏝️',
      lm: 'rajaampat',
    },
    { id: 24, r: 4, c: 8, side: 3, type: 'chance', name: 'Takdir', icon: '🎴' },
    { id: 25, r: 5, c: 8, side: 3, type: 'tax', name: 'Pajak Kota', icon: '🏛️' },
    {
      id: 26,
      r: 6,
      c: 8,
      side: 3,
      type: 'city',
      group: 'ibukota',
      name: 'Jakarta',
      cost: 340000,
      lm: 'monas',
      lmName: 'Monas',
    },
    {
      id: 27,
      r: 7,
      c: 8,
      side: 3,
      type: 'city',
      group: 'ibukota',
      name: 'Bali',
      cost: 370000,
      lm: 'pura',
      lmName: 'Pura Ulun Danu',
    },
  ];

  const CHANCE_CARDS = [
    { id: 'bonus', title: 'Panen Raya Pasar Malam!', desc: 'Terima bonus tunai +Rp 250.000.', good: true },
    { id: 'gostart', title: 'Undangan Balai Kota', desc: 'Maju ke petak MULAI & terima gaji!', good: true },
    { id: 'tax', title: 'Audit Pajak Nusantara', desc: 'Bayar pajak kota sebesar Rp 150.000.', good: false },
    {
      id: 'festival',
      title: 'Tiket VIP Festival',
      desc: 'Menuju Festival Nusantara untuk gandakan sewa!',
      good: true,
    },
    { id: 'jailfree', title: 'Surat Jalan Sakti', desc: 'Dapat 1 kartu bebas Gili Terasing.', good: true },
    {
      id: 'fly',
      title: 'Kapal Charter Pinisi',
      desc: 'Giliran depan langsung terbang ke petak mana saja!',
      good: true,
    },
    {
      id: 'jump_lm',
      title: 'Wahyu Membangun!',
      desc: 'Langsung loncat ke kotamu & bangun Landmark gratis!',
      good: true,
    },
    {
      id: 'umkm',
      title: 'Hibah UMKM Digital',
      desc: 'Terima Rp 85.000 per kota milikmu (maks Rp 340.000).',
      good: true,
    },
    { id: 'jail', title: 'Tersesat di Laut', desc: 'Masuk Gili Terasing!', good: false },
  ];

  CHANCE_CARDS.push(
    ...[
      ['pasar', 'Pekan Rempah', 'Masuk Pasar Rempah dan pilih satu keuntungan.'],
      ['sail', 'Angin Muson', 'Maju tiga petak dan jalankan aksinya.'],
      ['shield', 'Payung Keraton', 'Tangkis satu tagihan sewa atau pajak.'],
      ['rest', 'Mata Air Suci', 'Jurus siap lagi. Jurus sekali pakai tetap terbatas.'],
      ['bird', 'Pesan Rangkong', 'Dapat dua kesempatan ganjil atau genap.'],
      ['pearls', 'Selam Mutiara', 'Dapat 100 ribu dan 75 ribu per pulau wisata.'],
      ['harvest', 'Lumbung Desa', 'Tambah 200 ribu saat melewati Mulai berikutnya.'],
      ['fair', 'Pesta Lampion', 'Sewa satu properti acak naik. Tanpa properti, terima 120 ribu.'],
      ['tide', 'Arus Selat', 'Lemparan berikutnya membawa 20 ribu per langkah.'],
      ['roads', 'Perawatan Jalan', 'Bayar 40 ribu per properti, minimal 40 ribu.', false],
      ['storm', 'Badai di Selat', 'Kembali dua petak dan jalankan aksinya.', false],
      ['dock', 'Bea Pelabuhan', 'Bayar 100 ribu dan 50 ribu per pulau wisata.', false],
    ].map(([id, title, desc, good = true]) => ({ id, title, desc, good })),
  );
  // [kode, nama, tingkat, asal cerita/inspirasi, nama jurus, kemampuan, harga koin, harga berlian]
  const characters = [
    [
      'gatotkaca',
      'Gatotkaca',
      'SSR',
      'Pewayangan Jawa',
      'Otot Kawat',
      'Saat dadu kembar, peluang 32% melompat ke kota sendiri dan membangun landmark gratis.',
      4500,
      95,
    ],
    [
      'kancil',
      'Si Kancil',
      'R',
      'Fabel Nusantara',
      'Akal Seribu',
      'Bayar sewa 15% lebih murah dan terima gaji 12% lebih besar.',
      1400,
      32,
    ],
    [
      'nyai',
      'Nyai Roro Kidul',
      'SR',
      'Pesisir selatan Jawa',
      'Ombak Selatan',
      'Sewa wisata milikmu naik 50%. Peluang 32% bebas pajak dan kartu buruk.',
      3000,
      65,
    ],
    [
      'buto',
      'Buto Ijo',
      'R',
      'Jawa Tengah',
      'Tenaga Raksasa',
      'Modal bertambah 120 ribu dan biaya membangun turun 20%.',
      1600,
      35,
    ],
    [
      'garuda',
      'Garuda Sakti',
      'SR',
      'Mitologi Nusantara',
      'Sayap Surya',
      'Sewa kota naik 15%. Akurasi bidikan naik 15 poin persentase. Saat dadu kembar, peluang 20% mendapat landmark gratis.',
      2800,
      60,
    ],
    [
      'hanoman',
      'Hanoman',
      'SSR',
      'Ramayana',
      'Lompatan Putih',
      'Diskon akuisisi 35%. Kota yang kamu ambil alih langsung menjadi landmark.',
      4500,
      95,
    ],
    [
      'timun',
      'Timun Mas',
      'R',
      'Jawa Tengah',
      'Benih Emas',
      'Terima 45 ribu setiap kali kamu membeli atau meningkatkan properti.',
    ],
    [
      'barong',
      'Barong',
      'SSR',
      'Bali',
      'Tarian Pelindung',
      'Sewa pertama yang harus kamu bayar di setiap putaran papan ditanggung Barong.',
    ],
    [
      'srikandi',
      'Srikandi',
      'SR',
      'Pewayangan Jawa',
      'Panah Tepat',
      'Bidikan dadu selalu tepat sasaran. Dadu kembar menghasilkan 40 ribu.',
    ],
    [
      'pocong',
      'Pocong',
      'R',
      'Legenda urban Jawa',
      'Lompat Malam',
      'Kebal pengasingan di Gili. Saat tiba di sana, dapat bonus 90 ribu.',
    ],
    [
      'pitung',
      'Si Pitung',
      'SR',
      'Betawi',
      'Jagoan Betawi',
      'Jika kasmu di bawah 600 ribu, bayar separuh sewa. Bonus modal awal 100 ribu.',
    ],
    [
      'kunti',
      'Kuntilanak',
      'SSR',
      'Legenda urban Kalimantan',
      'Tawa Malam',
      'Lawan yang membayar sewa di kotamu dikenai tambahan 70 ribu. Bebas pajak.',
    ],
    [
      'cindelaras',
      'Cindelaras',
      'R',
      'Jawa Timur',
      'Kokok Fajar',
      'Dapat 110 ribu saat mengambil kartu Takdir, termasuk kartu buruk.',
    ],
    [
      'mandalika',
      'Putri Mandalika',
      'SR',
      'Lombok',
      'Nyale Bercahaya',
      'Wisata setengah harga. Dapat 100 ribu saat bersandar di Pelabuhan.',
    ],
    [
      'cenderawasih',
      'Cenderawasih',
      'SSR',
      'Terinspirasi fauna Papua',
      'Terbang Tinggi',
      'Sekali per laga, gunakan Terbang untuk memilih petak tujuan sebagai ganti lemparan.',
    ],
    [
      'beji',
      'Bujang Beji',
      'SR',
      'Kalimantan Barat',
      'Perisai Kapuas',
      'Biaya peningkatan bangunan turun 30%. Nilai jual aset mencapai 100%.',
    ],
    [
      'saweri',
      'Sawerigading',
      'SSR',
      'Epos La Galigo, Sulawesi',
      'Layar Terkembang',
      'Gaji naik 150 ribu. Setiap melewati Mulai, dapat satu kendali ganjil atau genap lagi.',
    ],
    [
      'malin',
      'Malin Kundang',
      'R',
      'Sumatra Barat',
      'Kutukan Batu',
      'Bangun landmark setengah harga. Setiap terkena pajak, terima pengembalian 75%.',
    ],
    [
      'komo',
      'Komo',
      'SR',
      'Terinspirasi komodo NTT',
      'Jejak Naga',
      'Dapat 100 ribu setiap kali dadu kembar. Jika bertemu naga laut, hadiahmu dua kali lipat.',
    ],
    [
      'lutung',
      'Lutung Kasarung',
      'UR',
      'Sunda',
      'Langkah Rimba',
      'Gaji naik 180 ribu setiap melewati Mulai.',
    ],
    [
      'jonggrang',
      'Roro Jonggrang',
      'UR',
      'Prambanan',
      'Seribu Candi',
      'Bangun dan tingkatkan properti dengan diskon 25%.',
    ],
    ['cindaku', 'Cindaku', 'UR', 'Kerinci, Jambi', 'Auman Kerinci', 'Sewa kotamu naik 25%.'],
    [
      'burung',
      'Panglima Burung',
      'UR',
      'Cerita Dayak, Kalimantan',
      'Sayap Enggang',
      'Modal awal bertambah 250 ribu.',
    ],
    [
      'biwar',
      'Biwar',
      'UR',
      'Mimika, Papua',
      'Penakluk Naga',
      'Saat menemui naga laut, terima tambahan 200 ribu.',
    ],
    ['rangda', 'Rangda', 'UR', 'Bali', 'Penjaga Batas', 'Menangkal semua kartu Takdir yang merugikan.'],
    ['keong', 'Keong Mas', 'EX', 'Jawa Timur', 'Cahaya Cangkang', 'Setiap pembangunan menghasilkan 80 ribu.'],
    [
      'basuki',
      'Naga Basuki',
      'EX',
      'Mitologi Bali',
      'Sang Penjaga',
      'Terima 12 ribu per langkah hasil dadu.',
    ],

    ['pahit', 'Si Pahit Lidah', 'UR', 'Sumatra Selatan', 'Sumpah Batu', 'Sewa landmark naik 40%.'],
    ['hijau', 'Putri Hijau', 'UR', 'Deli', 'Benteng Deli', 'Memulai laga dengan satu perisai.'],
    ['kebo', 'Kebo Iwa', 'UR', 'Bali', 'Batu Penyangga', 'Diskon bangunan 20%.'],
    [
      'katak',
      'Bujang Katak',
      'UR',
      'Bangka Belitung',
      'Lompat Rawa',
      'Dapat 130 ribu jika hasil dadu maksimal 5.',
    ],
    [
      'bidara',
      'Aji Bidara Putih',
      'UR',
      'Kutai',
      'Titah Muara',
      'Potongan pajak 60% dan bonus gaji 80 ribu.',
    ],
    ['sri', 'Dewi Sri', 'EX', 'Jawa dan Bali', 'Padi Berkah', 'Gaji bertambah 45 ribu per properti.'],
    ['blorong', 'Nyi Blorong', 'EX', 'Jawa', 'Sisik Kencana', 'Sewa naik 20% dan modal bertambah 120 ribu.'],
    [
      'antaboga',
      'Antaboga',
      'EX',
      'Wayang Jawa',
      'Napas Bumi',
      'Dapat 90 ribu saat dadu genap. Harta naga bertambah 80 ribu.',
    ],
    ['genderuwo', 'Genderuwo', 'SSR', 'Jawa', 'Penunggu Beringin', 'Sewa kota bertambah 55 ribu.'],
    ['wewe', 'Wewe Gombel', 'SSR', 'Semarang', 'Selendang Kabut', 'Bayar sewa 18% lebih murah.'],
    ['tuyul', 'Tuyul', 'SSR', 'Cerita rakyat Jawa', 'Kantong Gaib', 'Dapat 55 ribu setiap lemparan ganjil.'],
    ['banaspati', 'Banaspati', 'SSR', 'Jawa', 'Bola Bara', 'Dapat 115 ribu saat dadu kembar.'],
    ['kuyang', 'Kuyang', 'SSR', 'Kalimantan', 'Terbang Malam', 'Terima 85 ribu saat melangkah 9 atau lebih.'],
    ['jabar', 'Gubernur Jabar', 'TOKOH', 'Karikatur · Indonesia', 'Gotong Royong', 'Biaya bangun turun 28%.'],
    [
      'sawit',
      'Raja Sawit',
      'TOKOH',
      'Karikatur · Indonesia',
      'Panen Raya',
      'Bonus 210 ribu setiap melewati Mulai.',
    ],
    [
      'kayu',
      'Tukang Kayu Ijazah Asli',
      'TOKOH',
      'Karikatur · Indonesia',
      'Pahat Emas',
      'Sewa hotel dan landmark naik 35%.',
    ],
    [
      'kerja',
      '19jt Pekerjaan',
      'TOKOH',
      'Karikatur · Indonesia',
      'Kurir Cepat',
      'Modal awal bertambah 275 ribu.',
      105000,
      2100,
    ],
    [
      'situs',
      'Pencari Situs',
      'TOKOH',
      'Karikatur · Indonesia',
      'Jejak Harta',
      'Dapat 95 ribu saat melangkah 6 sampai 8.',
      120000,
      2400,
    ],
    [
      'jendral',
      'Mayor Jendral',
      'TOKOH',
      'Karikatur · Indonesia',
      'Benteng Baja',
      'Potongan sewa 22%.',
      135000,
      2700,
    ],
    [
      'sekretaris',
      'Sekretaris Presiden',
      'TOKOH',
      'Karikatur · Indonesia',
      'Surat Kilat',
      'Dapat 80 ribu setiap lemparan genap.',
      150000,
      3000,
    ],
    [
      'athena',
      'Athena',
      'DEWA',
      'Olimpus · Yunani',
      'Perisai Aegis',
      'Sewa turun 25% dan biaya bangun turun 15%.',
    ],
    ['hades', 'Hades', 'DEWA', 'Dunia bawah · Yunani', 'Gerbang Arwah', 'Sewa semua properti meningkat 32%.'],
    [
      'poseidon',
      'Poseidon',
      'DEWA',
      'Laut Aegea · Yunani',
      'Arus Trisula',
      'Dapat 12 ribu per langkah dadu. Sewa wisata naik 60%.',
    ],
    [
      'zeus',
      'Zeus',
      'DEWA',
      'Raja Olimpus · Yunani',
      'Petir Penguasa',
      'Dapat 15 ribu per langkah dadu, tambahan 180 ribu saat kembar, dan sewa milikmu naik 25%.',
    ],
  ].map(([id, name, rar, region, skill, perk, buyCoins, buyGems]) => ({
    id,
    name,
    rar,
    region,
    skill,
    perk,
    buyCoins: buyCoins || { R: 1500, SR: 3000, SSR: 4500 }[rar],
    buyGems: buyGems || { R: 32, SR: 65, SSR: 95 }[rar],
  }));
  const maps = [
    {
      id: 'pagi',
      rar: 'R',
      art: 'day',
      name: 'Pulau Nusantara',
      desc: 'Gaji tambahan 50 ribu saat melewati Mulai.',
    },
    {
      id: 'senja',
      rar: 'SR',
      buyCoins: 3800,
      buyGems: 65,
      art: 'dusk',
      name: 'Senja Bali',
      desc: 'Festival melipatgandakan sewa 3×, hingga batas 8×.',
    },
    {
      id: 'malam',
      rar: 'UR',
      art: 'night',
      name: 'Teluk Naga',
      desc: 'Naga laut muncul tiap dua giliranmu dan membawa hadiah lebih besar.',
    },
    {
      id: 'istana',
      art: 'istanamas',
      rar: 'EX',
      name: 'Istana Keong Mas',
      desc: 'Setiap pembangunan mengembalikan 35 ribu kepada pemain.',
    },
    {
      id: 'kayangan',
      art: 'alamnaga',
      rar: 'EX',
      name: 'Kayangan Basuki',
      desc: 'Naga laut muncul setiap giliranmu dan membawa hadiah 60 ribu.',
    },
  ];

  maps.push(
    ...[
      ['toba', 'Danau Toba', 'UR', 'Potongan pajak 40% untuk semua pemain.'],
      ['padar', 'Teluk Padar', 'UR', 'Sewa semua pulau wisata naik 50%.'],
      ['borneo', 'Rimba Kalimantan', 'UR', 'Biaya membangun hotel dan landmark turun 20%.'],
      ['sawah', 'Lembah Dewi Sri', 'EX', 'Bonus panen 30 ribu per properti ketika melewati Mulai.'],
      ['kawah', 'Gua Antaboga', 'EX', 'Dadu kembar membawa 100 ribu dari gua kristal.'],
    ].map(([id, name, rar, desc]) => ({ id, art: id, name, rar, desc })),
  );
  DICE_SKINS.push({
    id: 'penyu',
    name: 'Penyu Surya',
    rar: 'EX',
    baseHex: '#092972',
    rimHex: '#ffce55',
    pipHex: '#fff6c1',
    amount: 90000,
    trigger: 'even',
    perk: 'Jumlah genap memberi bonus 90 ribu.',
    redeem: true,
  });
  const landmarks = {
    1: 'lmmedan',
    2: 'lmampera',
    4: 'lmleuit',
    6: 'lmsate',
    8: 'lmbogor',
    9: 'lmyogya',
    11: 'lmsolo',
    12: 'lmsura',
    13: 'lmcandi',
    15: 'lmgandrung',
    18: 'lmfort',
    19: 'lmmadu',
    20: 'lmlumbung',
    22: 'lmgong',
    26: 'lmmonas',
    27: 'lmpura',
  };
  const groups = {
    sumatera: '#fb8037',
    jabar: '#26d2dc',
    diy: '#e87bcb',
    jatim: '#fb4647',
    sulkal: '#977eee',
    ntm: '#4b83df',
    ibukota: '#f8b817',
    wisata: '#14bd78',
  };
  const byId = (list) => Object.fromEntries(list.map((x) => [x.id, x]));
  const rates = { 1: [61, 32, 6, 1], 5: [52, 35, 10, 3], 10: [41, 38, 15, 6] };
  const specialRates = { 1: [55, 30, 10, 3, 2], 5: [42, 34, 14, 6, 4], 10: [30, 34, 19, 10, 7] };
  const levels = ['R', 'SR', 'SSR', 'UR', 'EX'];

  // Interval tetap mulai tengah malam WIB, termasuk ketika melintasi batas bulan.
  const eventStart = Date.UTC(2026, 0, 1) - 7 * 3600000,
    windowMs = 15 * 86400000;
  const festival = [
    ['Kirab Keong Mas', 'keong', 'istana'],
    ['Gelora Basuki', 'basuki', 'kayangan'],
    ['Pesona Blorong', 'blorong', 'istana'],
    ['Panen Kencana', 'sri', 'sawah'],
    ['Bara Antaboga', 'antaboga', 'kawah'],
  ];
  const season = (now = Date.now()) => {
    const idx = Math.floor((+now - eventStart) / windowMs);
    const pick = (arr) => arr[((idx % arr.length) + arr.length) % arr.length];
    const [name, hero, mapId] = pick(festival);
    const charm = pick(PENDANTS.filter((x) => x.rar === 'EX')).id;
    const dice = pick(DICE_SKINS.filter((x) => x.rar === 'EX' && !x.redeem)).id;
    const ur = pick([
      'pahit',
      'hijau',
      'kebo',
      'katak',
      'bidara',
      'lutung',
      'jonggrang',
      'cindaku',
      'burung',
      'biwar',
      'rangda',
    ]);
    return {
      idx,
      key: 'E' + idx,
      name,
      hero,
      charm,
      dice,
      ur,
      map: maps.find((x) => x.id === mapId),
      ids: [hero, charm, dice, mapId],
      ends: new Date(eventStart + (idx + 1) * windowMs),
    };
  };
  function nextEvent(id, now = Date.now()) {
    for (let i = 0; i < 7; i++) {
      const event = season(now);
      if (event.ids.includes(id)) return new Date(+event.ends - windowMs);
      now = event.ends;
    }
  }
  const randomItem = (list, rng = Math.random) => list[Math.floor(rng() * list.length)];
  function shuffle(list, rng = Math.random) {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  // Tiap kategori punya biaya dan jaminan terpisah. Jaminan UR reguler tidak kedaluwarsa.
  const urLimit = 40;
  const sagaRates = { 1: [70, 20, 9, 1], 5: [62, 22, 14, 2], 10: [50, 25, 22, 3] };
  const sagaGroups = [
    ['genderuwo', 'wewe', 'tuyul', 'banaspati', 'kuyang'],
    ['jabar', 'sawit', 'kayu'],
    ['athena', 'hades', 'poseidon'],
    ['zeus'],
  ];
  const pools = {
    saga: { name: 'Saga', coins: 6000, gems: 120, art: ['jabar', 'zeus'], prizes: 'Hantu · Tokoh · Dewa' },
    chars: {
      name: 'Karakter',
      coins: 2400,
      gems: 48,
      art: ['cindaku', 'jonggrang'],
      prizes: 'Karakter R hingga UR',
    },
    pendants: {
      name: 'Jimat',
      coins: 1500,
      gems: 30,
      art: ['talawang', 'mask'],
      prizes: 'Jimat R hingga UR',
    },
    dice: {
      name: 'Dadu',
      coins: 3200,
      gems: 64,
      art: ['macan', 'komodo'],
      prizes: 'Jimat R · Dadu SR, SSR dan UR',
    },
    maps: {
      name: 'Peta',
      coins: 4000,
      gems: 80,
      art: ['ship', 'dragon'],
      prizes: 'Jimat R · Senja Bali SR · Karakter SSR · 4 peta UR',
    },
    season: { name: 'Musiman', coins: 4800, gems: 96 },
  };
  function price(type, currency, n) {
    if (!Object.hasOwn(pools, type) || !['coins', 'gems'].includes(currency) || ![1, 5, 10].includes(n))
      return Infinity;
    return pools[type][currency] * n;
  }
  function rewardType(type, level, rng) {
    if (type === 'season')
      return randomItem(level === 4 ? ['chars', 'pendants', 'maps', 'dice'] : ['chars', 'pendants'], rng);
    if (type === 'dice') return level === 0 ? 'pendants' : 'dice';
    if (type === 'maps') return ['pendants', 'maps', 'chars', 'maps'][level];
    return type;
  }
  function award(profile, kind, rar, event, rng) {
    const catalog = { chars: characters, pendants: PENDANTS, maps, dice: DICE_SKINS }[kind];
    let options = catalog.filter((x) => x.rar === rar && (rar !== 'EX' || event.ids.includes(x.id)));
    if (kind === 'chars' && rar === 'UR' && event.featured)
      options = options.filter((x) => x.id === event.ur);
    if (kind === 'maps' && rar === 'UR') {
      const missing = options.filter((m) => !profile.ownedMaps[m.id]);
      if (missing.length) options = missing;
    }
    if (kind === 'dice' && rar === 'UR') {
      const missing = options.filter((d) => !profile.ownedDice.includes(d.id));
      if (missing.length) options = missing;
    }
    return grant(profile, kind, randomItem(options, rng));
  }
  function grant(profile, kind, { id, rar }) {
    const owned = {
      chars: profile.ownedChars,
      pendants: profile.pendants,
      maps: profile.ownedMaps,
      dice: profile.ownedDice,
    }[kind];
    const previous = kind === 'dice' ? Number(owned.includes(id)) : owned[id] || 0;
    const max = kind === 'maps' || kind === 'dice' ? 1 : 3;
    const level = Math.min(max, previous + 1);
    const refund =
      previous < max
        ? 0
        : {
            chars: 500,
            pendants: 300,
            dice: { SR: 600, SSR: 900, UR: 1800, EX: 3000 }[rar],
            maps: rar === 'SR' ? 750 : 2500,
          }[kind];
    profile.coins += refund;
    if (kind === 'dice') {
      if (!previous) owned.push(id);
    } else owned[id] = level;
    return { id, rar, kind, level, refund, isNew: previous === 0 };
  }
  // Gacha bonus Pass tidak memakai saldo atau mengubah penghitung gacha berbayar.
  function passDraw(profile, kind, rng = Math.random, now = Date.now()) {
    const event = season(now);
    return kind === 'season'
      ? award(profile, rewardType('season', 4, rng), 'EX', event, rng)
      : award(profile, kind, 'UR', event, rng);
  }
  // Harga dibayar satu kali sebelum animasi. Lewati tidak mengundi ulang.
  function draw(profile, type, currency, n, rng = Math.random, now = Date.now()) {
    const cost = price(type, currency, n);
    if (!Number.isFinite(cost) || !Number.isSafeInteger(profile[currency]) || profile[currency] < cost)
      return [];
    profile[currency] -= cost;
    if (type === 'saga')
      return Array.from({ length: n }, () => {
        let v = rng() * 100;
        const tier = sagaRates[n].findIndex((w) => (v -= w) < 0);
        const id = randomItem(sagaGroups[tier], rng);
        return grant(
          profile,
          'chars',
          characters.find((x) => x.id === id),
        );
      });
    const special = type === 'season',
      event = { ...season(now), featured: special },
      weights = (special ? specialRates : rates)[n],
      results = [];
    if (special && profile.pity?.key !== event.key)
      profile.pity = { key: event.key, count: profile.pity?.count || 0 };
    if (!special) profile.urPity ??= {};
    for (let i = 0; i < n; i++) {
      let v = rng() * 100;
      let level = weights.findIndex((w) => (v -= w) < 0);
      if (i === n - 1) {
        const floor = n === 10 ? 2 : n === 5 ? 1 : 0;
        if (level < floor && !results.some((item) => levels.indexOf(item.rar) >= floor)) level = floor;
      }
      if (special) {
        if (++profile.pity.count >= 30) level = 4;
        if (level === 4) profile.pity.count = 0;
      } else {
        const count = (profile.urPity[type] || 0) + 1;
        if (count >= urLimit) level = 3;
        profile.urPity[type] = level === 3 ? 0 : count;
      }
      results.push(award(profile, rewardType(type, level, rng), levels[level], event, rng));
    }
    return results;
  }
  return {
    pools,
    sagaRates,
    landmarks,
    urLimit,
    specialRates,
    levels,
    season,
    nextEvent,
    passDraw,
    characters,
    hero: byId(characters),
    pendants: PENDANTS,
    charm: byId(PENDANTS),
    dice: DICE_SKINS,
    die: byId(DICE_SKINS),
    maps,
    groups,
    regions: GROUP_COLORS,
    tiles: RAW_TILES,
    cards: CHANCE_CARDS,
    cash: STARTING_CASH,
    salary: START_SALARY,
    bail: JAIL_BAIL,
    shuffle,
    randomItem,
    price,
    rates,
    draw,
  };
})();
if (typeof module !== 'undefined') module.exports = Data;
