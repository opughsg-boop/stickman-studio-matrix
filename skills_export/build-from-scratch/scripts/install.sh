#!/usr/bin/env bash
# Installs the "build-it-from-scratch" engine. Run from anywhere: bash scripts/install.sh
# Safe to run again (every step skips what is already there).
set -u
SK="$(cd "$(dirname "$0")/.." && pwd)"; E="$SK/engine"; cd "$E"
say() { echo "[install] $*"; }
need() { command -v "$1" >/dev/null 2>&1; }

need node || { say "ERROR: Node.js 18+ is required (apt-get install -y nodejs or nvm)."; exit 1; }
need python3 || { say "ERROR: python3 is required."; exit 1; }
need ffmpeg || { say "ffmpeg missing, trying apt-get"; (sudo -n true 2>/dev/null && S=sudo || S=""; $S apt-get update -qq && $S apt-get install -y -qq ffmpeg) || { say "ERROR: install ffmpeg"; exit 1; }; }

say "npm install"; npm install --no-audit --no-fund --loglevel=error || exit 1
say "python packages"; pip install -q faster-whisper numpy pillow 2>/dev/null || pip install -q --break-system-packages faster-whisper numpy pillow || exit 1

# Playwright + headless Chromium (the renderer is a WebGL page driven by Playwright)
if [ ! -e node_modules/playwright ]; then
  if [ -d "$(npm root -g)/playwright" ]; then ln -sfn "$(npm root -g)/playwright" node_modules/playwright
  else npm install --no-save --no-audit --no-fund playwright@1 || exit 1; fi
fi
node -e "require('playwright').chromium.launch({args:['--no-sandbox']}).then(b=>b.close()).then(()=>console.log('[install] chromium ok'))" 2>/dev/null \
  || { say "installing chromium"; npx playwright install --with-deps chromium || npx playwright install chromium || exit 1; }

say "assets (models, textures, sounds; ~1.7 GB, several minutes)"
bash assets/fetch_library.sh     || say "WARN library fetch failed"     # Quaternius animals/people/nature (CC0) + Renderpeople scan
python3 assets/fetch_polyhaven.py || say "WARN polyhaven fetch failed"  # ground textures (needed by env.ground) + props (CC0)
bash assets/fetch_sfx.sh         || say "WARN sfx fetch failed"         # Mixkit sound beds/calls
bash assets/fetch_ual.sh         || say "WARN UAL fetch skipped (optional animation library)"

say "verify: ground presets still"; node tools/grounds_test.mjs && ls -l runs/grounds_test/sheet.jpg
bash "$SK/scripts/check.sh"
