#!/usr/bin/env python3
"""Generate realistic neural TTS narration (Ava & Andrew) for MB 360 modules and sections."""

from __future__ import annotations

import asyncio
import hashlib
import json
import re
import shutil
import subprocess
import tempfile
from pathlib import Path

from bs4 import BeautifulSoup, NavigableString
import edge_tts

REPO_ROOT = Path(__file__).resolve().parent.parent
BOOK_DIR = REPO_ROOT / "workbook" / "_book"
AUDIO_DIR = REPO_ROOT / "workbook" / "audio"
MANIFEST_PATH = AUDIO_DIR / "manifest.json"

VOICES = {
    "ava": {
        "id": "en-US-AvaMultilingualNeural",
        "label": "Ava (Female, Neural)",
        "gender": "female",
    },
    "andrew": {
        "id": "en-US-AndrewMultilingualNeural",
        "label": "Andrew (Male, Neural)",
        "gender": "male",
    },
}

UNIT_AND_TERM_SUBS = [
    (re.compile(r"\bng/µL\b"), "nanograms per microliter"),
    (re.compile(r"\bmg/mL\b"), "milligrams per milliliter"),
    (re.compile(r"\bµL/well\b"), "microliters per well"),
    (re.compile(r"\bµL\b"), "microliters"),
    (re.compile(r"\bmL\b"), "milliliters"),
    (re.compile(r"°C\b"), " degrees Celsius"),
    (re.compile(r"×\s*g\b"), "times g"),
    (re.compile(r"\bOD600\b"), "O D 600"),
    (re.compile(r"\bOD450\b"), "O D 450"),
    (re.compile(r"\b95%T\b"), "95 percent transmittance"),
    (re.compile(r"\b100%T\b"), "100 percent transmittance"),
    (re.compile(r"\b1:1000\b"), "1 to 1000"),
    (re.compile(r"\b1:100\b"), "1 to 100"),
    (re.compile(r"\b1:10\b"), "1 to 10"),
    (re.compile(r"\b1:2\b"), "1 to 2"),
    (re.compile(r"\b2:1\b"), "2 to 1"),
    (re.compile(r"\b10\^5\b"), "10 to the 5th"),
    (re.compile(r"\bCO\s+(\d)"), r"Course Outcome \1"),
    (re.compile(r"\bBV-BRC\b"), "B V B R C"),
    (re.compile(r"\bSQK-RBK114\b"), "S Q K R B K 114"),
    (re.compile(r"\bFLO-MIN114\b"), "F L O M I N 114"),
    (re.compile(r"\bNO-MISS\b"), "no miss"),
    (re.compile(r"\bdsDNA HS\b"), "double-stranded DNA high sensitivity"),
    (re.compile(r"\bgDNA\b"), "genomic DNA"),
    (re.compile(r"\bCTAB\b"), "C-tab"),
    (re.compile(r"\bWST\b"), "W S T"),
    (re.compile(r"\bPBS\b"), "P B S"),
    (re.compile(r"\bTSB\b"), "T S B"),
    (re.compile(r"\bTSA\b"), "T S A"),
    (re.compile(r"\bELN\b"), "E L N"),
    (re.compile(r"\bPPE\b"), "P P E"),
    (re.compile(r"\bCGA\b"), "C G A"),
    (re.compile(r"\bCDS\b"), "C D S"),
    (re.compile(r"\bPPI\b"), "P P I"),
    (re.compile(r"\bRPM\b"), "R P M"),
    (re.compile(r"\bDIN\b"), "D I N"),
    (re.compile(r"\bIF-A\b"), "I F A"),
    (re.compile(r"\bSPH-1\b"), "S P H 1"),
    (re.compile(r"\bnm\b"), "nanometers"),
    (re.compile(r"\bmin\b"), "minutes"),
    (re.compile(r"\bsec\b"), "seconds"),
    (re.compile(r"\bcols\b"), "columns"),
    (re.compile(r"\be\.g\.,?"), "for example,"),
    (re.compile(r"\bi\.e\.,?"), "that is,"),
    (re.compile(r"https?://\S+"), ""),
    (re.compile(r"→"), " to "),
    (re.compile(r"±"), " plus or minus "),
    (re.compile(r"≥"), " greater than or equal to "),
    (re.compile(r"≤"), " less than or equal to "),
    (re.compile(r"\s*&\s*"), " and "),
]


def clean_speech_text(raw: str) -> str:
    text = raw.replace("\xa0", " ").replace("—", ", ").replace("–", " to ")
    text = re.sub(r"\[[^\]]*\]", "", text)  # strip inline citations [1] if any
    text = re.sub(r"\(\s*\)", "", text)
    for pat, repl in UNIT_AND_TERM_SUBS:
        text = pat.sub(repl, text)
    text = re.sub(r"\s+([.,;:!?])", r"\1", text)
    text = re.sub(r"\.\.+", ".", text)
    text = re.sub(r"\s+", " ", text).strip()
    return text


def extract_section_text(section_tag) -> tuple[str, str]:
    """Return (section_title, narration_text) from a <section class="level2"> element."""
    clone = BeautifulSoup(str(section_tag), "html.parser").find("section")
    for junk in clone.select(
        "script, style, iframe, .anchorjs-link, .slide-link, .listen-section-btn, "
        ".mobile-toc, #refs, .references, input[type='checkbox']"
    ):
        junk.decompose()

    h2 = clone.find("h2")
    title = h2.get_text(" ", strip=True) if h2 else section_tag.get("id", "Section")

    # Convert superscripts like 10^5^ to natural phrasing
    for sup in clone.find_all("sup"):
        sup_text = sup.get_text(strip=True)
        if sup_text.isdigit():
            sup.replace_with(NavigableString(f" to the power of {sup_text}"))

    parts: list[str] = []
    # Collect readable blocks in document order
    for el in clone.find_all(["h2", "h3", "h4", "p", "li", "tr", "figcaption"]):
        # Skip nested paragraphs inside <li> that we'll read at <li> level? Actually handle carefully:
        if el.name == "p" and el.find_parent("li") is not None:
            continue
        if el.name == "li":
            # Read direct text + non-list children only so nested <ul>/<ol> aren't duplicated
            li_clone = BeautifulSoup(str(el), "html.parser").find("li")
            for nested in li_clone.find_all(["ul", "ol"]):
                nested.decompose()
            txt = li_clone.get_text(" ", strip=True)
        elif el.name == "tr":
            cells = [c.get_text(" ", strip=True) for c in el.find_all(["th", "td"])]
            txt = ", ".join(c for c in cells if c)
        else:
            txt = el.get_text(" ", strip=True)

        if not txt:
            continue
        if el.name in ("h2", "h3", "h4", "li", "tr", "figcaption") and not txt.endswith((".", "!", "?", ":")):
            txt += "."
        parts.append(txt)

    narration = clean_speech_text(" ".join(parts))
    return title, narration


def get_duration(path: Path) -> float:
    out = subprocess.check_output(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=noprint_wrappers=1:nokey=1",
            str(path),
        ],
        text=True,
    ).strip()
    return round(float(out), 2)


def split_text_chunks(text: str, max_chars: int = 1800) -> list[str]:
    if len(text) <= max_chars:
        return [text]
    sentences = re.split(r"(?<=[.!?])\s+", text)
    chunks: list[str] = []
    cur = ""
    for sent in sentences:
        if not sent:
            continue
        if len(sent) > max_chars:
            # Hard-wrap extra-long sentence on spaces
            words = sent.split(" ")
            for w in words:
                if cur and len(cur) + 1 + len(w) > max_chars:
                    chunks.append(cur)
                    cur = w
                else:
                    cur = f"{cur} {w}".strip()
        elif cur and len(cur) + 1 + len(sent) > max_chars:
            chunks.append(cur)
            cur = sent
        else:
            cur = f"{cur} {sent}".strip()
    if cur:
        chunks.append(cur)
    return chunks


async def synth_chunk(text: str, voice_id: str, out_raw: Path, timeout_s: int = 90, idle_s: int = 20) -> None:
    safe_text = (
        text.replace("®", "")
        .replace("™", "")
        .replace(">", " greater than ")
        .replace("<", " less than ")
        .replace("\u201c", '"')
        .replace("\u201d", '"')
        .replace("\u2018", "'")
        .replace("\u2019", "'")
    )
    safe_text = re.sub(r"\s+", " ", safe_text).strip()
    for attempt in range(6):
        try:
            communicate = edge_tts.Communicate(safe_text, voice_id)
            async def _read_stream() -> int:
                total = 0
                with out_raw.open("wb") as f:
                    stream = communicate.stream().__aiter__()
                    while True:
                        try:
                            msg = await asyncio.wait_for(stream.__anext__(), timeout=idle_s)
                        except StopAsyncIteration:
                            break
                        if msg["type"] == "audio":
                            data = msg["data"]
                            f.write(data)
                            total += len(data)
                return total

            nbytes = await asyncio.wait_for(_read_stream(), timeout=timeout_s)
            if nbytes < 500:
                raise RuntimeError("Empty audio received")
            dur_chunk = get_duration(out_raw)
            min_chunk_dur = max(0.3, len(safe_text) / 28.0)
            if dur_chunk < min_chunk_dur:
                raise RuntimeError(
                    f"Truncated chunk audio ({dur_chunk:.2f}s < {min_chunk_dur:.2f}s for {len(safe_text)} chars)"
                )
            return
        except Exception as exc:
            out_raw.unlink(missing_ok=True)
            print(
                f"  retry {attempt + 1}/6 for {out_raw.name}: {type(exc).__name__}: {exc}",
                flush=True,
            )
            if attempt == 5:
                raise RuntimeError(f"Failed synthesizing {out_raw.name}: {exc}") from exc
            await asyncio.sleep(2.0 * (attempt + 1))


async def synth_one(
    sem: asyncio.Semaphore,
    text: str,
    voice_key: str,
    voice_id: str,
    out_path: Path,
    tmp_dir: Path,
    entry: dict,
    rel_file: str,
    progress: dict,
    manifest: dict,
) -> float:
    chunks = split_text_chunks(text, max_chars=900)
    async with sem:
        part_paths: list[Path] = []
        list_path = tmp_dir / f"{out_path.parent.name}_{out_path.stem}_{voice_key}.txt"
        try:
            for ci, chunk in enumerate(chunks):
                part = tmp_dir / f"{out_path.parent.name}_{out_path.stem}_{voice_key}_p{ci:02d}.mp3"
                await synth_chunk(chunk, voice_id, part, timeout_s=90, idle_s=20)
                part_paths.append(part)

            if len(part_paths) == 1:
                ffmpeg_cmd = [
                    "ffmpeg",
                    "-y",
                    "-loglevel",
                    "error",
                    "-i",
                    str(part_paths[0]),
                    "-ac",
                    "1",
                    "-ar",
                    "24000",
                    "-b:a",
                    "32k",
                    str(out_path),
                ]
            else:
                list_path.write_text(
                    "\n".join(f"file '{p.as_posix()}'" for p in part_paths) + "\n",
                    encoding="utf-8",
                )
                ffmpeg_cmd = [
                    "ffmpeg",
                    "-y",
                    "-loglevel",
                    "error",
                    "-f",
                    "concat",
                    "-safe",
                    "0",
                    "-i",
                    str(list_path),
                    "-ac",
                    "1",
                    "-ar",
                    "24000",
                    "-b:a",
                    "32k",
                    str(out_path),
                ]

            subprocess.run(ffmpeg_cmd, check=True)
            dur = get_duration(out_path)
            min_total_dur = len(text) / 25.0
            if dur < min_total_dur:
                raise RuntimeError(
                    f"Concatenated audio {out_path.name} too short: {dur:.1f}s < {min_total_dur:.1f}s for {len(text)} chars"
                )
            entry["durations"][voice_key] = dur
            progress["done"] += 1
            chunk_note = f", {len(chunks)} chunks" if len(chunks) > 1 else ""
            print(
                f"[{progress['done']}/{progress['total']}] {rel_file} ({dur:.1f}s, {out_path.stat().st_size // 1024} KB{chunk_note})",
                flush=True,
            )
            if progress["done"] % 5 == 0 or progress["done"] == progress["total"]:
                MANIFEST_PATH.write_text(json.dumps(manifest, indent=2), encoding="utf-8")
            return dur
        finally:
            list_path.unlink(missing_ok=True)
            for p in part_paths:
                p.unlink(missing_ok=True)


async def main() -> None:
    import sys

    selected_mods = None
    if len(sys.argv) > 1:
        selected_mods = {f"module-{int(x):02d}" for x in sys.argv[1:]}

    AUDIO_DIR.mkdir(parents=True, exist_ok=True)
    old_manifest = {}
    if MANIFEST_PATH.exists():
        try:
            old_manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
        except json.JSONDecodeError:
            old_manifest = {}

    old_modules = old_manifest.get("modules", {})
    manifest = {
        "voices": VOICES,
        "defaultVoice": "ava",
        "modules": {},
    }

    sem = asyncio.Semaphore(3)
    tasks = []
    reused = 0
    progress = {"done": 0, "total": 0}

    with tempfile.TemporaryDirectory() as tmp:
        tmp_dir = Path(tmp)
        for mod_num in range(1, 9):
            mod_key = f"module-0{mod_num}"
            html_path = BOOK_DIR / f"{mod_key}.html"
            if not html_path.exists():
                raise FileNotFoundError(f"Missing rendered HTML: {html_path}")

            soup = BeautifulSoup(html_path.read_text(encoding="utf-8"), "html.parser")
            main_el = soup.find("main", id="quarto-document-content")
            h1 = main_el.find("h1")
            mod_title = h1.get_text(" ", strip=True) if h1 else f"Module {mod_num}"
            sections_out = []

            prev_sections = {
                s["id"]: s for s in old_modules.get(mod_key, {}).get("sections", [])
            }

            mod_audio_dir = AUDIO_DIR / mod_key
            mod_audio_dir.mkdir(parents=True, exist_ok=True)

            for idx, sec in enumerate(main_el.find_all("section", class_="level2", recursive=False)):
                sec_id = sec.get("id")
                if not sec_id:
                    continue
                sec_title, narration = extract_section_text(sec)
                if not narration:
                    continue
                text_hash = hashlib.sha256(narration.encode("utf-8")).hexdigest()[:16]
                entry = {
                    "id": sec_id,
                    "title": sec_title,
                    "hash": text_hash,
                    "files": {},
                    "durations": {},
                }
                prev_entry = prev_sections.get(sec_id, {})

                for vkey, vinfo in VOICES.items():
                    rel_file = f"audio/{mod_key}/{idx:02d}-{sec_id}-{vkey}.mp3"
                    out_path = REPO_ROOT / "workbook" / rel_file
                    entry["files"][vkey] = rel_file
                    if (
                        prev_entry.get("hash") == text_hash
                        and out_path.exists()
                        and out_path.stat().st_size > 1000
                    ):
                        try:
                            entry["durations"][vkey] = get_duration(out_path)
                            reused += 1
                            continue
                        except Exception:
                            pass
                        if selected_mods is None or mod_key in selected_mods:
                            tasks.append((narration, vkey, vinfo["id"], out_path, entry, rel_file))
                    elif out_path.exists() and out_path.stat().st_size > 1000 and (
                        not prev_entry or selected_mods is None or mod_key not in selected_mods
                    ):
                        try:
                            entry["durations"][vkey] = get_duration(out_path)
                            reused += 1
                            continue
                        except Exception:
                            pass
                        if selected_mods is None or mod_key in selected_mods:
                            tasks.append((narration, vkey, vinfo["id"], out_path, entry, rel_file))
                    elif selected_mods is None or mod_key in selected_mods:
                        tasks.append((narration, vkey, vinfo["id"], out_path, entry, rel_file))

                sections_out.append(entry)

            manifest["modules"][mod_key] = {
                "title": mod_title,
                "sections": sections_out,
            }

        progress["total"] = len(tasks)
        scope_label = f" (modules: {sorted(selected_mods)})" if selected_mods else ""
        print(f"Reused {reused} existing clips; synthesizing {len(tasks)} audio clips (4 concurrent){scope_label}...", flush=True)
        if tasks:
            coros = [
                synth_one(sem, narration, vkey, vid, out_path, tmp_dir, entry, rel_file, progress, manifest)
                for (narration, vkey, vid, out_path, entry, rel_file) in tasks
            ]
            await asyncio.gather(*coros)

    MANIFEST_PATH.write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    total_clips = sum(
        len(s["durations"]) for m in manifest["modules"].values() for s in m["sections"]
    )
    total_bytes = sum(p.stat().st_size for p in AUDIO_DIR.rglob("*.mp3"))
    print(f"Done: {total_clips} clips with durations, {total_bytes / (1024 * 1024):.2f} MB total -> {MANIFEST_PATH}", flush=True)


if __name__ == "__main__":
    asyncio.run(main())
