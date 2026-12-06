#!/usr/bin/env bash
# Quick health check of the engine. Prints OK/MISSING per item; exit 1 if something required is missing.
SK="$(cd "$(dirname "$0")/.." && pwd)"; E="$SK/engine"; cd "$E"; bad=0
ok() { echo "OK      $1"; }; miss() { echo "MISSING $1"; bad=1; }
for c in node python3 ffmpeg; do command -v $c >/dev/null && ok "$c" || miss "$c"; done
[ -d node_modules/three ] && ok "npm deps" || miss "npm deps (npm install)"
[ -e node_modules/playwright ] && ok "playwright" || miss "playwright"
python3 -c "import faster_whisper" 2>/dev/null && ok "faster-whisper" || miss "faster-whisper"
[ -f assets/lib/animals_pack/Cow.glb ] && ok "3D library" || miss "3D library (bash assets/fetch_library.sh)"
[ -f assets/ph_tex/interlocking_concrete_pavers/diff.jpg ] && ok "ground textures" || miss "ground textures (python3 assets/fetch_polyhaven.py)"
[ -n "$(ls assets/sfx/wind 2>/dev/null)" ] && ok "sound library" || echo "WARN    sound library empty (bash assets/fetch_sfx.sh) - videos still render, beds are skipped"
for f in run.mjs pipeline/render.mjs pipeline/plan.mjs renderer/scene.js renderer/realism.js renderer/grounds.js; do node --check "$f" 2>/dev/null && ok "syntax $f" || miss "syntax $f"; done
exit $bad
