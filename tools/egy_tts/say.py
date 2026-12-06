"""Egyptian Arabic TTS with NAMAA-Egyptian-TTS (MIT, Chatterbox). Usage: say.py <text-file> <out.wav> [--ref ref.wav]
One line of the text file = one chunk; chunks are joined with a short pause."""
import sys, torch, torchaudio as ta
from huggingface_hub import snapshot_download
from safetensors.torch import load_file
from chatterbox import mtl_tts
src, out = sys.argv[1], sys.argv[2]
ref = sys.argv[sys.argv.index("--ref") + 1] if "--ref" in sys.argv else None
torch.manual_seed(7)
ck = snapshot_download("NAMAA-Space/NAMAA-Egyptian-TTS")
m = mtl_tts.ChatterboxMultilingualTTS.from_pretrained(device="cpu")
m.t3.load_state_dict(load_file(f"{ck}/t3_mtl23ls_v2.safetensors", device="cpu")); m.t3.eval()
parts = []
for line in open(src, encoding="utf8"):
    line = line.strip()
    if not line: continue
    kw = dict(language_id="ar", exaggeration=0.6, cfg_weight=0.5)
    if ref: kw["audio_prompt_path"] = ref
    w = m.generate(line, **kw); parts += [w, torch.zeros(1, int(m.sr * 0.15))]
    print("done:", line, flush=True)
ta.save(out, torch.cat(parts, 1), m.sr)
