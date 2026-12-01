# best-arcade-game-20261201-2000

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/erlansyahm90-code/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/erlansyahm90-code/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

**PENYEBERANG TERAKHIR: Sungai Lete** — game arcade 3D (Three.js, offline penuh) untuk bounty make.fun "Make the best arcade game" ($100 USDC). Feri terakhir di sungai orang mati: antar 100 arwah sebelum bulan tenggelam — dan arwah ke-100 di manifest adalah namamu sendiri.

## Run it

```sh
node serve.ts
```

Lalu buka http://localhost:8080.

## Cara main

- **← → / A D** — kemudikan feri
- **↑ / W** — arus lebih cepat • **↓ / S** — arus lebih lambat (untuk merapat ke dermaga)
- **SPASI** — boost (cooldown 4 dtk)
- **R** — restart instan • **P** — jeda • klik juga bisa

## Aturan

- Merapat **pelan** ke dermaga yang menyala untuk menjemput arwah bernama; antar mereka ke dermaga seberang sesuai panah di kartu penumpang.
- **NYARIS (+25)**: lewat <1 m dari karang tanpa menabrak.
- **Feri penuh (4 arwah)**: tarif antar ×2, tapi feri lebih lambat & lebar.
- **Pusaran**: menyedot & mematikan bila tersentuh; tepinya jalan pintas (+15 & dorongan).
- 3 nyawa. 3 babak: Dermaga Senja → Arus Tengah (kabut, pusaran) → Bulan Tenggelam (ngarai sempit, arus deras). Antar arwah ke-100 (SANG PENYEBERANG) = ending fajar; R di layar ending = mode endless.

## Struktur source (satu tugas per file)

| File | Tugas |
| --- | --- |
| `game/index.html` | Halaman + CSS HUD |
| `game/vendor/three.min.js` | Three.js r128 (vendor, bukan source kita) |
| `game/src/config.js` | Semua angka penyeimbang + daftar arwah + babak |
| `game/src/input.js` | Keyboard + pointer |
| `game/src/river.js` | Dunia: langit, bulan, air, tebing, dermaga, karang, pusaran |
| `game/src/ferry.js` | Feri + arwah yang menumpang |
| `game/src/passengers.js` | Nama/cerita arwah + manifest 100 |
| `game/src/waves.js` | Sutradara eskalasi wave/babak |
| `game/src/audio.js` | Suara sintetis WebAudio (nol file, nol jaringan) |
| `game/src/hud.js` | HUD DOM + layar judul/game over/fajar |
| `game/src/shots.js` | Adegan screenshot deterministik (`?shot=`) |
| `game/src/main.js` | Loop utama, tabrakan, skor, kamera |

## Screenshot

4 adegan asli dari kode game (`shots.json`): `1-cover.jpg` (Babak 2, HUD lengkap), `2-graze.jpg` (NYARIS + feri penuh), `3-gorge.jpg` (Babak 3 + manifest 99/100), `4-gameover.jpg` (GAME OVER + skor final). Dibuat ulang dengan `tests/shots.py` (headless Chromium), diverifikasi lewat `tests/playtest.py` (main nyata sampai game over + restart instan, console bersih).

## Lisensi

MIT — lihat `LICENSE`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=na5b0mqg&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
