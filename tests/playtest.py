#!/usr/bin/env python3
"""Playtest PENYEBERANG TERAKHIR tanpa ?shot=: judul -> mulai (Enter) -> kemudi
-> tunggu sampai game over (tanpa kemudi, karang pasti menabrak).
Verifikasi lewat DOM (evaluate patchright tidak melihat global halaman):
skor, nyawa, panel layar, dan kebersihan console."""
import sys
from patchright.sync_api import sync_playwright

PORT = sys.argv[1] if len(sys.argv) > 1 else "8081"

def hud(pg):
    return pg.evaluate("""() => ({
      score: document.querySelector('#hud-score').textContent,
      lives: document.querySelector('#hud-lives').textContent.trim().slice(0, 8),
      wave: document.querySelector('#hud-wave').textContent,
      manifest: document.querySelector('#hud-manifest').textContent,
      aboard: document.querySelector('#hud-aboard').textContent,
      panel: (document.querySelector('#hud-screen').textContent || '').slice(0, 60),
      event: document.querySelector('#hud-event').textContent.slice(0, 80),
    })""")

with sync_playwright() as p:
    browser = p.chromium.launch(args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--no-sandbox"])
    pg = browser.new_page(viewport={"width": 1280, "height": 720})
    errors = []
    pg.on("console", lambda m: errors.append(f"{m.type}: {m.text}") if m.type == "error" else None)
    pg.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
    pg.goto(f"http://127.0.0.1:{PORT}/", wait_until="load")
    pg.wait_for_timeout(2000)
    h = hud(pg)
    print("T+0 judul:", h["panel"][:50], "| skor:", h["score"])
    assert "PENYEBERANG" in h["panel"], "panel judul tidak tampil!"
    pg.keyboard.press("Enter")
    pg.wait_for_timeout(1500)
    h = hud(pg)
    print("T+1.5 mulai:", "panel kosong" if not h["panel"] else h["panel"][:40], "| skor:", h["score"])
    assert not h["panel"], "game tidak mulai sesudah Enter!"
    # Kemudi + atur kecepatan beberapa detik (uji input menjawab).
    pg.keyboard.down("ArrowLeft"); pg.wait_for_timeout(700); pg.keyboard.up("ArrowLeft")
    pg.keyboard.down("ArrowRight"); pg.wait_for_timeout(700); pg.keyboard.up("ArrowRight")
    pg.keyboard.down("ArrowUp"); pg.wait_for_timeout(800); pg.keyboard.up("ArrowUp")
    pg.keyboard.press(" ")
    pg.wait_for_timeout(1000)
    h = hud(pg)
    print("T+~5 kemudi ok:", h["wave"], "|", h["manifest"], "|", h["aboard"], "| event:", h["event"][:60])
    # Diam tanpa kemudi: karang akan menabrak sampai game over (maks 150 dtk).
    over = None
    for t in range(0, 150, 5):
        pg.wait_for_timeout(5000)
        h = hud(pg)
        if "GAME OVER" in h["panel"] or "FAJAR" in h["panel"]:
            over = (t + 5, h); break
        if t % 20 == 0:
            print(f"T+{t+5} main: skor {h['score']} nyawa {h['lives']} {h['wave']} {h['manifest']}")
    if over:
        print(f"GAME BERAKHIR T+{over[0]} dtk: panel={over[1]['panel'][:70]} | skor final {over[1]['score']} | nyawa {over[1]['lives']}")
    else:
        print("BELUM game over setelah 150 dtk; HUD terakhir:", h)
    # Restart instan dengan R.
    pg.keyboard.press("r")
    pg.wait_for_timeout(1200)
    h = hud(pg)
    print("Sesudah R: panel kosong" if not h["panel"] else f"panel: {h['panel'][:40]}", "| skor:", h["score"], "| nyawa:", h["lives"])
    print("CONSOLE ERROR:", errors if errors else "(bersih)")
    browser.close()
