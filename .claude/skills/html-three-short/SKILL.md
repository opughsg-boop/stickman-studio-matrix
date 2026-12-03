---
name: html-three-short
description: Make a vertical 9:16 animated short as ONE self-contained HTML file with three.js (flat 2D-cartoon characters with bean heads in a rich 3D world, purple-blue low-sun light, moving camera, captions 1-2 words timed to a voice-over, record-and-download button), published as an artifact with the downloads capability. Use for "فيديو زي ده بالـ HTML / three.js", "ثبّت المهارة" with this style, or any cartoon 3D short built in the browser.
---

# HTML three.js short (cow-eyes style)

The user speaks Egyptian Arabic. Reply in short, simple Egyptian Arabic. Never ask them to run commands.

## When to use
- The user wants the browser version (HTML + three.js), not the run.mjs diorama pipeline. The diorama pipeline is in `diorama-video-maker`.

## Look (approved 2026-12-03)
- Flat 2D-cartoon characters: round white bean heads, dot eyes, expressive brows and mouths, thick dark outlines, simple clothes. Expression changes on every story beat.
- Rich 3D world (the template is a Botswana cattle post; swap the world for another story).
- Warm low sun about an hour before sunset; long purple-blue shadows (never black); gentle bloom; depth of field on the background.
- Camera never still: low, wide, slow glide or push-in; cut every 2-4 s (wide, close-up, over-the-shoulder).
- Captions: 1-2 Arabic words at a time, big, bold, white with a black outline, centred, timed to the voice.
- Only captions on screen.

## Workflow
1. Save the script (one spoken sentence per line) to `script.txt`, and the voice to `voice.wav` (see `scripts/align_captions.md`).
2. Copy `template/index.html`. Replace the world, the characters and the shot list for the new story, keeping the same engine (renderer, lights, camera, caption block, record button).
3. Caption timings: align with `pipeline/align.py` and embed the array (see `scripts/align_captions.md`).
4. Test in a headless browser (Playwright, chromium preinstalled, `chromium.launch()` with no options): no console errors; a screenshot at t=20 s; check luma and that captions show.
5. Make the publishable copy: `python3 scripts/embed_audio.py index.html voice.wav standalone.html`.
6. Publish with the Artifact tool and capability `downloads` (so the record button can save): `capabilities: {"downloads": true}`, and in the record code use `window.claude.use('downloads')` then `save({filename, data: blob})`, falling back to a normal `<a download>` link.
7. Send the viewer the link. Say that the recording button saves a webm through the platform and may ask the viewer to confirm.

## Known gaps (say these to the user)
- Audio sync, recording and FPS were tested only in software rendering; test in a real browser.
- The brief asks for hard cuts; CLAUDE.md's style lock asks for a continuous camera. Decide per video with the user.
- A page can read a local voice file only if it is embedded (the Artifact has no local files).

## Files
- `template/index.html`: the working engine (the cow-eyes story).
- `scripts/embed_audio.py`: embed the voice into one file.
- `scripts/align_captions.md`: caption timing steps.
