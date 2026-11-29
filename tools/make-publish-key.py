#!/usr/bin/env python3
"""Lock a GitHub key behind a password so Riley can publish from Edit shop.

    python3 tools/make-publish-key.py

It asks for:
  1. a fine-grained GitHub token that can only write to this repo
     (github.com/settings/personal-access-tokens/new, Repository access:
     Only select repositories -> gnarly-shop, Permissions: Contents -> Read and write)
  2. the password Riley will type in Edit shop

Neither is shown or stored in plain text. It writes publish-key.json (the token
encrypted with AES-GCM, key stretched from the password with PBKDF2-SHA256,
600,000 rounds). Commit and push that file. To change the password or replace
an expired token, run this again.
"""
import base64, getpass, json, os, pathlib, sys, urllib.request
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC

ROOT = pathlib.Path(__file__).resolve().parent.parent
ROUNDS = 600_000
COMMON = {"password", "password1", "password123", "123456", "12345678", "qwerty", "letmein", "riley", "riley123", "admin"}

token = (os.environ.get("GH_PUBLISH_TOKEN") or getpass.getpass("GitHub token (hidden): ")).strip()
if not token.startswith(("github_pat_", "ghp_")):
    sys.exit("That doesn't look like a GitHub token.")

# make sure the token can actually reach the repo before locking it
req = urllib.request.Request("https://api.github.com/repos/Trylen22/gnarly-shop",
                             headers={"Authorization": f"Bearer {token}", "Accept": "application/vnd.github+json"})
try:
    with urllib.request.urlopen(req, timeout=15) as r:
        perms = json.load(r).get("permissions", {})
except Exception as e:
    sys.exit(f"GitHub didn't accept that token: {e}")
# that reports the account's rights, not the token's, so also try a harmless write (an unused blob)
req = urllib.request.Request("https://api.github.com/repos/Trylen22/gnarly-shop/git/blobs", method="POST",
                             data=json.dumps({"content": "publish check", "encoding": "utf-8"}).encode(),
                             headers={"Authorization": f"Bearer {token}", "Accept": "application/vnd.github+json"})
try:
    urllib.request.urlopen(req, timeout=15).close()
except Exception:
    sys.exit("The token can read the repo but can't write to it. Give it Contents: Read and write.")

pw = os.environ.get("PUBLISH_PASSWORD") or getpass.getpass("Password for Riley (hidden): ")
confirm_needed = "PUBLISH_PASSWORD" not in os.environ
if pw.lower() in COMMON or len(pw) < 10:
    print("Warning: that password is short or very common. The locked key is public, so a common")
    print("password can be guessed and the key unlocked by anyone.")
    if os.environ.get("PUBLISH_WEAK_OK") != "yes" and input("Use it anyway? (type yes) ").strip().lower() != "yes":
        sys.exit("Stopped. Nothing was written.")
if confirm_needed and getpass.getpass("Type the password again: ") != pw:
    sys.exit("The passwords didn't match. Nothing was written.")

salt, iv = os.urandom(16), os.urandom(12)
key = PBKDF2HMAC(algorithm=hashes.SHA256(), length=32, salt=salt, iterations=ROUNDS).derive(pw.encode())
ct = AESGCM(key).encrypt(iv, token.encode(), None)
b64 = lambda b: base64.b64encode(b).decode()
(ROOT / "publish-key.json").write_text(json.dumps({"v": 1, "kdf": "PBKDF2-SHA256", "rounds": ROUNDS,
                                                   "salt": b64(salt), "iv": b64(iv), "data": b64(ct)}, indent=1) + "\n")
print("publish-key.json written. Commit and push it, then Riley can tap Publish in Edit shop.")
