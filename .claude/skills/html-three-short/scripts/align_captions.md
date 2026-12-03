# Caption timing (no new script needed)
1. Save the voice as WAV (24 kHz mono): `ffmpeg -y -i voice.ogg -ac 1 -ar 24000 voice.wav`.
2. Transcribe: `python3 pipeline/transcribe.py voice.wav asr.json --lang ar`.
3. Align the exact script: `python3 pipeline/align.py asr.json script.txt transcript.json`.
4. From transcript.json, build a JS array of 1-2 word captions {t0, t1, text}; never mix two spoken lines.
5. Put that array in the template's timing block (the comment "timing (aligned with pipeline/align.py)").
