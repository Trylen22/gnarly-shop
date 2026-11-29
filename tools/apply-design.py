#!/usr/bin/env python3
"""Publish a design Riley made with "Edit shop".

    python3 tools/apply-design.py ~/Downloads/gnarly-design.json

Photos she uploaded are inside the file as data URLs. This writes each one to
img/u-<hash>.jpg, swaps in the path, and saves design.json in the site root.
Then commit and push; the live site picks it up in about a minute.
"""
import base64, datetime, hashlib, json, pathlib, re, sys

root = pathlib.Path(__file__).resolve().parent.parent
src = pathlib.Path(sys.argv[1]).expanduser()
design = json.loads(src.read_text())
if not isinstance(design.get("products"), list):
    sys.exit("That file isn't a Gnarly Shop design (no products list).")

written = 0
def fix(v):
    global written
    if isinstance(v, str) and v.startswith("data:image/"):
        m = re.match(r"data:image/(\w+);base64,(.*)", v, re.S)
        raw = base64.b64decode(m.group(2))
        ext = "jpg" if m.group(1) in ("jpeg", "jpg") else m.group(1)
        name = f"img/u-{hashlib.sha1(raw).hexdigest()[:12]}.{ext}"
        p = root / name
        if not p.exists():
            p.write_bytes(raw)
            written += 1
        return name
    if isinstance(v, list):
        return [fix(x) for x in v]
    if isinstance(v, dict):
        return {k: fix(x) for k, x in v.items()}
    return v

changes = design.pop("changes", None) or []
saved = design.pop("savedAt", None)
print(f"Riley's design{' from ' + saved[:16].replace('T', ' ') if saved else ''}:")
print("\n".join(f"  - {c}" for c in changes) if changes else "  (no change list in this file)")
print()

design.pop("basedOn", None)
design = fix(design)
design["version"] = datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds")
(root / "design.json").write_text(json.dumps(design, indent=1, ensure_ascii=False) + "\n")
print(f"design.json updated, {written} new photo(s) saved in img/")
