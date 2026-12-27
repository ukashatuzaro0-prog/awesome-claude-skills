"""Fill www/ with the game as the phone app shows it. Run by npm run sync, so it is always the latest invented version.

The game's code is copied as it is. Only the page's head changes (no home-screen parts) and native.js is added.
"""
import re
import shutil
from pathlib import Path

APP = Path(__file__).resolve().parent.parent
GAME = APP.parent / "football-manager-game-invented"
WWW = APP / "www"

shutil.rmtree(WWW, ignore_errors=True)
WWW.mkdir()
for f in ("engine.js", "clubs.js", "game.js", "people.js", "ui.js", "players.json"):
    shutil.copy(GAME / f, WWW / f)
shutil.copytree(GAME / "fonts", WWW / "fonts")
shutil.copy(APP / "app/native.js", WWW / "native.js")
shutil.copy(APP / "app/old.html", WWW / "old.html")
shutil.copy(APP / "node_modules/@capacitor/core/dist/capacitor.js", WWW / "capacitor.js")

css, n = re.subn(r"env\((safe-area-inset-\w+),0px\)", r"var(--\1,env(\1,0px))", (GAME / "style.css").read_text())
assert n >= 6, "the safe area rules in style.css have changed"
(WWW / "style.css").write_text(css + "\nhtml{-webkit-text-size-adjust:100%}a,button{-webkit-touch-callout:none}\n")

page = (GAME / "index.html").read_text()
a, b = page.index("<!-- The claude.ai copy"), page.index('<link rel="stylesheet" href="fonts/fonts.css">')
page = page[:a] + page[b:]
page = re.sub(r'<meta name="claude:search"[^>]*>\n', "", page)
page = page.replace("<title>Touchline: invented clubs</title>", "<title>Touchline</title>")
first = '<script src="engine.js"></script>'
assert page.count(first) == 1 and "manifest" not in page and "claude" not in page
(WWW / "index.html").write_text(page.replace(first, '<script src="capacitor.js"></script>\n<script src="native.js"></script>\n' + first))
print("www ready:", sum(1 for p in WWW.rglob("*") if p.is_file()), "files,", sum(p.stat().st_size for p in WWW.rglob("*") if p.is_file()) // 1024, "KB")
