# HTML three.js short style (approved 2026-12-03, cow-eyes video)

Use this style when the user asks for the "HTML / three.js" look. It is a separate path from run.mjs diorama plans.

- One self-contained HTML file. three.js from cdnjs at a pinned version (0.160.0). Audio embedded as a base64 data URI so the page works as a published artifact.
- Vertical 9:16, plays on load, with a "record and download" button (MediaRecorder on the canvas).
- Look: flat 2D cartoon characters (round white bean heads, dot eyes, expressive brows and mouths, thick dark outlines) inside a realistic-looking 3D world. Expression changes on every story beat.
- Light: warm low sun about an hour before sunset, long purple-blue soft shadows (never black), gentle bloom, depth of field on the background.
- Camera: never still; low, wide, slow glide or push-in; a new shot every 2-4 s (wide, close-up, over-the-shoulder).
- Captions: 1-2 Arabic words at a time, big, bold, white with a black outline, centred, timed to the narration (align with pipeline/align.py, then embed the timings).
- Text on screen: captions only, plus wordless icons if needed.

Known gaps to fix next time: sync and recording not yet tested in a real browser; real GPU frame rate untested; the brief asks for hard cuts, but CLAUDE.md's style lock asks for a continuous camera (decide per video with the user).

Reference build: runs/cow_eyes_html/index.html (published artifact GpLY92x643vZY8frQCreKm).
