#!/usr/bin/env python3
"""Playtest panjang: tahan ArrowUp (arus 1.6x) + boost berkala agar dunia
bergerak secepat mungkin di headless 2 FPS, tunggu sampai GAME OVER.
Poll HUD lewat DOM tiap 10 detik, maks 900 detik."""
import sys
from patchright.sync_api import sync_playwright

PORT = sys.argv[1] if len(sys.argv) > 1 else "8081"

def hud(pg):
    return pg.evaluate("""() => ({
      score: document.querySelector('#hud-score').textContent,
      lives: document.querySelector('#hud-lives').textContent.trim().slice(0, 8),
      wave: document.querySelector('#hud-wave').textContent,
      manifest: document.querySelector('#hud-manifest').textContent,
      panel: (document.querySelector('#hud-screen').textContent || '').slice(0, 80),
    })""")

with sync_playwright() as p:
    browser = p.chromium.launch(args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--no-sandbox"])
    pg = browser.new_page(viewport={"width": 1280, "height": 720})
    errors = []
    pg.on("console", lambda m: errors.append(f"{m.type}: {m.text}") if m.type == "error" else None)
    pg.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
    pg.goto(f"http://127.0.0.1:{PORT}/", wait_until="load")
    pg.wait_for_timeout(2000)
    pg.keyboard.press("Enter")
    pg.wait_for_timeout(1000)
    pg.keyboard.down("ArrowUp")  # arus penuh selama tes
    over = None
    for t in range(0, 900, 10):
        pg.keyboard.press(" ")
        pg.wait_for_timeout(10000)
        h = hud(pg)
        if "GAME OVER" in h["panel"] or "FAJAR" in h["panel"]:
            over = (t + 10, h); break
        print(f"T+{t+10}: skor {h['score']} nyawa {h['lives']} {h['wave']} {h['manifest']}", flush=True)
    pg.keyboard.up("ArrowUp")
    if over:
        print(f"GAME BERAKHIR T+{over[0]} dtk: {over[1]['panel'][:90]} | skor final {over[1]['score']}")
    else:
        print("BELUM game over setelah 900 dtk; HUD:", hud(pg))
    print("CONSOLE ERROR:", errors if errors else "(bersih)")
    browser.close()
