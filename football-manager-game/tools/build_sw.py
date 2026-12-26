"""Write sw.js, which keeps the whole game on the phone. Run it after changing any game file:

    python3 tools/build_sw.py
"""
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FILES = ["index.html", "style.css", "engine.js", "clubs.js", "game.js", "people.js", "ui.js", "players.json", "manifest.webmanifest"]


def build(root, name):
    """name marks this game's own files: two games on one site must not clear each other's, so neither may start with the other"""
    files = FILES + sorted(str(p.relative_to(root)) for d in ("fonts", "icons") for p in (root / d).iterdir() if p.suffix != ".txt")
    stamp = hashlib.sha256(b"".join(f.encode() + (root / f).read_bytes() for f in files)).hexdigest()[:12]
    (root / "sw.js").write_text(f"""/* Made by tools/build_sw.py. Do not edit. */
const NAME = '{name}-{stamp}', FILES = {json.dumps(['./'] + files)};
/* every file or none, so an update can never be half old and half new */
addEventListener('install', e => e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES.map(f => new Request(f, {{ cache: 'reload' }})))).then(() => skipWaiting())));
addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('{name}-') && n !== NAME).map(n => caches.delete(n)))).then(() => clients.claim())));
addEventListener('fetch', e => {{
  if (e.request.method !== 'GET' || !e.request.url.startsWith(registration.scope)) return;
  e.respondWith(caches.open(NAME).then(c => c.match(e.request, {{ ignoreSearch: true }})).then(r => r || fetch(e.request)));
}});
""")
    print(name, stamp, len(files), "files")


if __name__ == "__main__":
    build(ROOT, "touchline")
