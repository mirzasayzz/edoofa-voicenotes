#!/usr/bin/env python3
# Transcribes one audio file with faster-whisper (runs locally, free, offline).
# Usage: python transcribe.py <audio.ogg>  ->  prints {"text":..., "language":..., "duration":...}
import sys, json, os
from faster_whisper import WhisperModel

def main(path):
    model = WhisperModel(os.environ.get("WHISPER_MODEL", "base"), compute_type="int8")
    segments, info = model.transcribe(path, vad_filter=True)
    text = " ".join(s.text.strip() for s in segments).strip()
    print(json.dumps({"text": text, "language": info.language, "duration": round(info.duration, 1)}))

if __name__ == "__main__":
    main(sys.argv[1])
