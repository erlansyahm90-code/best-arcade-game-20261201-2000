// config.js — satu-satunya tempat angka penyeimbang PENYEBERANG TERAKHIR hidup.
// Semua modul lain membaca dari sini; juri bisa menelusuri angka dari file ini saja.
export const CFG = {
  // Dunia
  RIVER_HALF: [15, 13, 9],          // setengah lebar sungai per babak (1,2,3)
  FERRY_Z: 0,                        // feri diam di z=0; dunia yang mengalir ke arah kamera
  SPAWN_Z: -78,                      // garis spawn rintangan/dermaga
  DESPAWN_Z: 18,
  // Feri
  LATERAL_SPEED: 15,                 // unit/detik kiri-kanan
  FULL_SLOW_PER_PASSENGER: 0.08,    // feri penuh = lebih lambat & lebar (risiko-skor)
  FERRY_RADIUS: 1.25,
  // Arus (kecepatan maju dunia)
  SCROLL_BASE: 6.5,                  // unit/detik pada faktor kecepatan 1
  SPEED_MIN: 0.35,                   // pelan (untuk merapat ke dermaga)
  SPEED_MAX: 1.6,                    // cepat
  SPEED_STEP: 0.55,                  // per ketukan atas/bawah
  BOOST_MULT: 2.0,                   // spasi: burst singkat
  BOOST_TIME: 1.1,                   // detik
  BOOST_COOLDOWN: 4.0,              // detik
  // Nyawa & skor
  LIVES: 3,
  SCORE_PICKUP: 1000,
  SCORE_DELIVERY: 5000,
  FULL_FERRY_MULT: 2,                // tarif berlipat saat feri penuh 4 arwah
  SCORE_GRAZE: 2500,                  // NYARIS: lewat <1 m dari karang tanpa menabrak
  GRAZE_DIST: 3.1,                   // jarak pusat-ke-pusat yang masih dihitung nyaris
  SCORE_WHIRL_EDGE: 1500,
  GRAZE_CHAIN_MAX: 5,                // rantai NYARIS beruntun melipat bonus (x1..x5), putus saat tertabrak             // memotong tepi pusaran = shortcut berbayar
  WAVE_BONUS: 10000,                  // bonus tiap wave naik
  // Manifest: malam ini tinggal 12 arwah terakhir dari 100 (88 sudah diantar
  // sebelum permainan dimulai). Arwah ke-100 = SANG PENYEBERANG sendiri.
  MANIFEST_START: 88,
  MANIFEST_TOTAL: 100,
  SPIRITS_TO_WIN: 12,
  MAX_ABOARD: 4,
  // Dermaga
  DOCK_PICKUP_DIST: 4.2,             // jarak feri-dermaga agar arwah bisa naik
  DOCK_SLOW_MAX: 0.62,               // harus melambat di bawah ini untuk merapat
  // Rintangan
  ROCK_SPAWN_EVERY: [2.6, 1.9, 1.35],// detik antar karang per babak
  WHIRL_CHANCE: [0.0, 0.22, 0.34],   // peluang spawn pusaran (babak 1: belum ada)
  DOCK_SPAWN_EVERY: 7.0,             // detik antar dermaga berpenumpang
  // Babak: wave 1-2 = Dermaga Senja, 3-4 = Arus Tengah, 5-6 = Bulan Tenggelam
  WAVES_PER_BABAK: 2,
  DELIVERIES_PER_WAVE: 2,
  // Kamera (chase miring TETAP — bukan free-camera)
  CAM_POS: [0, 15.5, 17.5],
  CAM_LOOK: [0, 0, -6],
  CAM_FOLLOW_X: 0.45,                // seberapa jauh kamera mengikuti feri ke kiri-kanan
};

export const SPIRITS = [
  { name: 'Mbah Wiryo', story: 'tukang jamu — takut gelap' },
  { name: 'Nyai Sarti', story: 'penenun — rindu anaknya' },
  { name: 'Pak Dullah', story: 'nelayan — hilang di badai' },
  { name: 'Mbak Laras', story: 'sinden — suara terakhirnya' },
  { name: 'Ki Ageng', story: 'pandai besi — palu terakhir' },
  { name: 'Ning Ayu', story: 'penjual bunga — mawar layu' },
  { name: 'Bang Jali', story: 'sopir delman — kuda terakhir' },
  { name: 'Eyang Sumi', story: 'dukun beranak — doa terakhir' },
  { name: 'Mas Bimo', story: 'pemanjat kelapa — jatuh dari pucuk' },
  { name: 'Bu Ratna', story: 'guru ngaji — murid terakhir' },
  { name: 'Nak Tono', story: 'penjual layang-layang — benang putus' },
  { name: 'Mbah Sarinem', story: 'penjual dawet — gerobak terakhir' },
  // Arwah ke-100 — SELALU terakhir, tidak pernah diacak.
  { name: 'SANG PENYEBERANG', story: 'arwah ke-100 — namamu sendiri' },
];

export const BABAK = [
  { name: 'DERMAGA SENJA', sub: 'arus pelan • arwah pertama naik', fog: [70, 160], sky: 0x0e1a3d, water: 0x154e80 },
  { name: 'ARUS TENGAH', sub: 'karang rapat • pusaran • kabut', fog: [34, 95], sky: 0x0b1330, water: 0x0d3860 },
  { name: 'BULAN TENGGELAM', sub: 'ngarai sempit • arus deras', fog: [46, 120], sky: 0x1a1030, water: 0x1a2f58 },
];
