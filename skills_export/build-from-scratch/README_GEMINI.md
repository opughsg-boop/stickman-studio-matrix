# Quick start (for Gemini CLI / Jules / Antigravity or any agent with a shell)

1. Unzip: `unzip build-from-scratch-skill.zip && cd build-from-scratch`
2. Read `SKILL.md` fully. It is your instruction file (talk to the user only in short Egyptian Arabic; never ask them to run commands).
3. Install: `bash scripts/install.sh` (Node 18+, Python 3, ffmpeg, Chromium via Playwright, ~1.7 GB of CC0 assets downloaded; 5-15 min).
4. Check: `bash scripts/check.sh` → no `MISSING`. Still test: `cd engine && node tools/grounds_test.mjs` → `engine/runs/grounds_test/sheet.jpg`.
5. Tell the user: `تم تثبيت المهارة ✅ تحب نعمل فيديو عن فكرة جاهزة عندك، ولا أقترح عليك ١٠ أفكار؟`
6. Per video (from `engine/`):
   `node run.mjs --plan plans/<name>.mjs --audio runs/<name>/voice.ogg --script runs/<name>/script.txt --lang ar --out runs/<name> [--preview-only]`
   → `runs/<name>/final.mp4` + `sheet_final.jpg`.
Examples: `examples/` (8 plans, scripts, final frame sheets). Style: `docs/`. History: `archive/CONVERSATION.md`.
Licences: code = project's own; models Quaternius CC0, textures Poly Haven CC0, stickers Microsoft Fluent Emoji MIT, sounds Mixkit licence (see `engine/assets/LICENSES.md`).
