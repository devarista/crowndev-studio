"""Word times for the CEO's own recording, offline.

usage: python align.py <voice.wav> <voice-lines.txt> <out.json>

The words written are always the approved script words. The recording is only
measured: faster-whisper (local model, no network) gives the word times, and they
are matched to the script. Where the recogniser wrote something differently
("17" for "seventeen"), the measured span of that spot is shared between the
script words and counted in `timing_note`. Too many such words stops the run.
"""
import difflib
import json
import os
import pathlib
import re
import subprocess
import sys

MAX_SHARED = 0.08


def norm(word):
    return re.sub(r"[^a-z0-9]", "", word.lower())


def match(script, heard):
    """script: list of words. heard: list of (word, start, end). Returns (words, shared count)."""
    codes = difflib.SequenceMatcher(
        a=[norm(w) for w in script], b=[norm(w) for w, _, _ in heard], autojunk=False
    ).get_opcodes()
    out, shared = [], 0
    for tag, a1, a2, b1, b2 in codes:
        if tag == "equal":
            out += [{"word": script[a], "start": heard[b][1], "end": heard[b][2]} for a, b in zip(range(a1, a2), range(b1, b2))]
        elif a2 > a1:
            if b2 <= b1:
                raise SystemExit(f"ALIGN: not heard in the recording: {' '.join(script[a1:a2])}")
            start, end = heard[b1][1], heard[b2 - 1][2]
            step = (end - start) / (a2 - a1)
            out += [{"word": script[a1 + i], "start": start + i * step, "end": start + (i + 1) * step} for i in range(a2 - a1)]
            shared += a2 - a1
    if shared > MAX_SHARED * len(script):
        raise SystemExit(f"ALIGN: {shared} of {len(script)} words differ from the approved script. Check the recording.")
    return out, shared


def load_model(WhisperModel, name):
    """The model from the Hugging Face cache, also when HF_HOME points elsewhere. Never downloads."""
    for root in (None, str(pathlib.Path.home() / ".cache" / "huggingface" / "hub")):
        try:
            return WhisperModel(name, device="cpu", compute_type="int8", cpu_threads=4, local_files_only=True, download_root=root)
        except OSError as error:
            missing = error
    raise SystemExit(f"ALIGN: the speech model {name} is not on this computer: {missing}")


def main(wav, lines, out):
    os.environ["HF_HUB_OFFLINE"] = "1"
    import numpy
    from faster_whisper import WhisperModel

    name = os.environ.get("STUDIO_ALIGN_MODEL", "small.en")
    script = pathlib.Path(lines).read_text(encoding="utf-8").split()
    model = load_model(WhisperModel, name)
    # ffmpeg decodes the file, so the installed audio library's version does not matter.
    pcm = subprocess.check_output(["ffmpeg", "-v", "error", "-i", wav, "-ac", "1", "-ar", "16000", "-f", "f32le", "pipe:1"])
    segments, info = model.transcribe(numpy.frombuffer(pcm, numpy.float32), language="en", word_timestamps=True, condition_on_previous_text=False, beam_size=5)
    heard = [(w.word.strip(), w.start, w.end) for s in segments for w in s.words]
    words, shared = match(script, heard)
    for w in words:
        w["start"], w["end"] = round(w["start"], 3), round(w["end"], 3)
    data = {
        "source": "own",
        "seconds": round(info.duration, 3),
        "timing": "ALIGNED",
        "timing_note": f"faster-whisper {name}, offline word timestamps matched to the approved words; "
        f"{shared} word(s) share a measured span. Not a listening check.",
        "words": words,
    }
    pathlib.Path(out).write_text(json.dumps(data, indent=2), encoding="utf-8")
    print(f"aligned {len(words)} words, {shared} shared, {info.duration:.1f}s")


if __name__ == "__main__":
    main(*sys.argv[1:4])
