#!/usr/bin/env python3
"""Tangkap 4 screenshot asli game PENYEBERANG TERAKHIR (headless Chromium via patchright).
Dipakai: python shots.py [port] — serve dulu dengan `node serve.ts` di repo.
Menangkap console error + memastikan window.__lete ada (game jalan)."""
import json, sys, time
from patchright.sync_api import sync_playwright

PORT = sys.argv[1] if len(sys.argv) > 1 else "8080"
SHOTS = json.load(open("shots.json"))
OUT = "screenshots"

with sync_playwright() as p:
    browser = p.chromium.launch(args=[
        "--use-angle=swiftshader", "--enable-unsafe-swiftshader",
        "--no-sandbox", "--disable-gpu-sandbox",
    ])
    page = browser.new_page(viewport={"width": 1280, "height": 720})
    errors = []
    page.on("console", lambda m: errors.append(f"{m.type}: {m.text}") if m.type in ("error", "warning") else None)
    page.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
    for shot in SHOTS:
        url = f"http://127.0.0.1:{PORT}/?{shot['query'][1:]}"
        page.goto(url, wait_until="load", timeout=90000)
        page.wait_for_timeout(2800)
        ok = page.evaluate("!!window.__lete && !!window.__lete.state")
        state = page.evaluate("({screen: window.__lete.state.screen, score: window.__lete.state.score, lives: window.__lete.state.lives})") if ok else None
        page.screenshot(path=f"{OUT}/{shot['name']}", type="jpeg", quality=82, timeout=120000)
        print(f"{shot['name']}: game_ok={ok} state={state}")
    print("CONSOLE:", "\n".join(errors) if errors else "(bersih)")
    browser.close()
