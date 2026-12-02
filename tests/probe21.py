#!/usr/bin/env python3
"""Probe mekanik v2.1 PENYEBERANG TERAKHIR (deterministik lewat window.__lete):
1) NYARIS membangun rantai & membayar 250 x rantai,
2) tabrakan memutus rantai + mengurangi nyawa,
3) nyawa habis -> GAME OVER, R -> restart instan.
Jalankan: python probe21.py [port] (server serve.ts harus sudah jalan).
Memakai Playwright polos + biner Chromium cache patchright: evaluate
patchright berjalan di dunia terisolasi dan TIDAK melihat global halaman
(window.__lete), sedangkan Playwright polos melihatnya.
SwiftShader membuat waktu game berjalan jauh lebih lambat dari waktu nyata,
jadi karang tidak ditunggu mengalir — karang yang sudah spawn dipindah
langsung ke depan feri lewat __lete (posisi mesh memang milik dunia game)."""
import glob
import sys
from playwright.sync_api import sync_playwright

PORT = sys.argv[1] if len(sys.argv) > 1 else "8123"
EXE = glob.glob("/home/hatch/.cache/ms-playwright/chromium-*/chrome-linux64/chrome")[-1]

def st(pg):
    return pg.evaluate("""() => { const L = window.__lete; return {
      screen: L.state.screen, score: L.state.score, lives: L.state.lives,
      chain: L.state.chain, grazes: L.state.grazes, invuln: L.ferry.invuln,
      nrocks: L.rocks.length,
    }; }""")

def wait_any_rock(pg, timeout_s=240):
    """Tunggu karang yang BELUM pernah digraze (bendera grazed membuatnya
    tidak bisa memicu graze kedua) tersedia untuk dipentaskan."""
    for _ in range(timeout_s * 2):
        n = pg.evaluate("window.__lete.rocks.filter(r => !r.userData.grazed).length")
        if n > 0:
            return True
        pg.wait_for_timeout(500)
    return False

def stage(pg, mode):
    """Pindahkan karang segar pertama ke x=6, z=0.5; feri ke posisi graze/tabrak."""
    return pg.evaluate("""(mode) => {
      const L = window.__lete;
      const rock = L.rocks.find(r => !r.userData.grazed) || L.rocks[0];
      if (!rock) return null;
      rock.position.x = 6; rock.position.z = 0.5;
      const rad = rock.userData.radius;
      L.ferry.x = mode === 'graze' ? 6 + rad + 1.5 : 6;
      return { rad };
    }""", mode)

def wait_until(pg, pred, timeout_s=60):
    for _ in range(timeout_s * 2):
        s = st(pg)
        if pred(s):
            return s
        pg.wait_for_timeout(500)
    return st(pg)

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=EXE, args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--no-sandbox"])
    pg = browser.new_page(viewport={"width": 1280, "height": 720})
    errors = []
    pg.on("console", lambda m: errors.append(f"{m.type}: {m.text}") if m.type == "error" else None)
    pg.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
    pg.goto(f"http://127.0.0.1:{PORT}/", wait_until="load")
    pg.wait_for_timeout(2500)
    pg.keyboard.press("Enter")
    s = wait_until(pg, lambda s: s["screen"] == "play", 30)
    assert s["screen"] == "play", f"tidak mulai: {s}"
    print("MULAI ok: play, nyawa", s["lives"])

    # --- 1) Graze dua kali: rantai naik & skor dibayar 250 x rantai ---
    paid = []
    for attempt in range(2):
        assert wait_any_rock(pg), "karang tidak pernah spawn"
        before = st(pg)
        stage(pg, "graze")
        got = wait_until(pg, lambda s: s["grazes"] > before["grazes"], 60)
        assert got["grazes"] > before["grazes"], f"graze ke-{attempt+1} tidak tercatat (before={before}, got={got})"
        paid.append((got["chain"], got["score"] - before["score"]))
        print(f"GRAZE {attempt+1}: rantai x{got['chain']} skor +{got['score'] - before['score']} (total {got['score']})")
    assert paid[0][0] == 1 and paid[0][1] == 2500, f"graze 1 salah: {paid[0]}"
    assert paid[1][0] == 2 and paid[1][1] == 5000, f"graze 2 salah: {paid[1]}"
    print("RANTAI MEMBANGUN & MEMBAYAR x2500/x5000: OK")

    # --- 2) Tabrakan: rantai putus + nyawa berkurang ---
    assert wait_any_rock(pg), "karang tidak spawn untuk tabrakan"
    before = st(pg)
    stage(pg, "hit")
    hit = wait_until(pg, lambda s: s["lives"] < before["lives"], 60)
    assert hit["lives"] < before["lives"], f"tabrakan tidak tercatat (before={before}, got={hit})"
    assert hit["chain"] == 0, f"rantai tidak putus: {hit}"
    print(f"TABRAKAN: nyawa {before['lives']} -> {hit['lives']}, rantai putus ke x0: OK")

    # --- 3) Habiskan nyawa -> GAME OVER -> R restart ---
    for i in range(3):
        s = st(pg)
        if s["screen"] == "over":
            break
        # Tunggu masa kebal selesai dulu (2 detik waktu game).
        wait_until(pg, lambda s: s["invuln"] <= 0, 90)
        assert wait_any_rock(pg), "karang tidak spawn untuk tabrakan lanjutan"
        before = st(pg)
        stage(pg, "hit")
        wait_until(pg, lambda s: s["screen"] == "over" or s["lives"] < before["lives"], 60)
    s = st(pg)
    panel = pg.evaluate("document.querySelector('#hud-screen').textContent.slice(0, 60)")
    assert s["screen"] == "over" and "GAME OVER" in panel, f"tidak game over: {s} panel={panel}"
    print("GAME OVER tampil:", " ".join(panel.split())[:50])
    pg.keyboard.press("r")
    s = wait_until(pg, lambda s: s["screen"] == "play" and s["score"] == 0, 30)
    assert s["screen"] == "play" and s["score"] == 0 and s["lives"] == 3, f"restart gagal: {s}"
    print("R RESTART instan: OK (skor 0, nyawa 3)")
    print("CONSOLE ERROR:", errors if errors else "(bersih)")
    browser.close()
print("PROBE21: SEMUA LOLOS")
