# Records Musi's tour lines (needs kokoro-onnx, soundfile and ffmpeg). Run: python3 scripts/voice.py <folder with the Kokoro model>
import json, os, re, subprocess, sys
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
src = open("lib/guide.ts", encoding="utf8").read(); k = Kokoro(f"{sys.argv[1]}/kokoro-v1.0.onnx", f"{sys.argv[1]}/voices-v1.0.bin"); os.makedirs("public/voice", exist_ok=True)
CUTE = 1.2  # higher and a little smaller-sounding, without speeding the words up
for topic, body in re.findall(r"^  (\w+): \{ title: .*?steps: \[(.*?)\] \},?$", src, re.S | re.M):
    for i, text in enumerate(re.findall(r'text: "(.*?)"[ ,}]', body)):
        said = text.replace("Musi", "Mewzy").replace("’", "'").replace("Heyyy", "Heyy")
        a, r = k.create(said, voice="af_heart", speed=0.9, lang="en-us"); sf.write("/tmp/v.wav", a, int(r * CUTE))
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", "/tmp/v.wav", "-ar", "24000", "-ac", "1", "-b:a", "48k", f"public/voice/{topic}-{i}.mp3"], check=True); print(topic, i, round(len(a) / r / CUTE, 1), text[:50])
