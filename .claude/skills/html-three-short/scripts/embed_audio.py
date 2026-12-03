#!/usr/bin/env python3
"""Make a publishable single file: embed the voice WAV as a base64 data URI.
Usage: python3 embed_audio.py SOURCE.html VOICE.wav OUT.html
Replaces new Audio('voice.wav') with the inline audio so the page works as an artifact."""
import base64, sys
src, wav, out = sys.argv[1:4]
html = open(src, encoding='utf-8').read()
assert "new Audio('voice.wav')" in html, "page does not reference voice.wav in the expected form"
b64 = base64.b64encode(open(wav, 'rb').read()).decode()
html = html.replace("new Audio('voice.wav')", "new Audio('data:audio/wav;base64," + b64 + "')")
open(out, 'w', encoding='utf-8').write(html)
print('wrote', out, len(html), 'bytes')
