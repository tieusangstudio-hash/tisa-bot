"""What a chat turn did to the brain's memory, shown under the answer (0.190.0).

Owner, 16/10/2026: the memory list left the settings column; memory is handled in chat. Two things keep that honest:

- **A receipt.** A turn that saved, changed or forgot a memory gets one small line under the answer: "Đã nhớ: ... ·
  Hoàn tác". People see what TISA BOT keeps at the moment it keeps it, and undo it with one tap. The line is a hidden
  block (`<!-- TISA_NHO: {...} -->`) in a message stored through `push_to_chat`, so a refresh draws it again
  (dashboard/chat-nho.js).
- **No empty claims.** An answer that says "đã nhớ", "đã quên", "đã thu hồi" while nothing changed in the brain's
  memory and no memory tool wrote anything gets one line of fact under it, the same way an empty "xong em báo" does
  (`background_status`). Weak models say "done" without calling the tool; this catches it.

The truth comes from the files: a snapshot of `memory/` before the turn and one after. `memory_control.note_change`
covers what lives outside those files (agent lessons in the lesson store).
"""
from __future__ import annotations

import json
import os
import re
import time
from pathlib import Path
from typing import Dict, List, Optional

import lang as lang_mod
import lang_registry
import lexicon
import localefmt
import memory_control as MC

SKIP_DIRS = ("conversations", "runs")      # chat logs and run logs change every turn: not memory
MAX_ITEMS = 5


def _walk(mem: Path):
    if not mem.is_dir():
        return
    # os.walk with the skipped folders pruned: rglob stepped into conversations/ (one log a day, forever) and stat-ed
    # every file only to drop it, which on a synced drive is the slow part.
    for dirpath, dirnames, filenames in os.walk(mem):
        base = Path(dirpath)
        dirnames[:] = sorted(d for d in dirnames if d not in SKIP_DIRS)
        for name in sorted(filenames):
            p = base / name
            if p.suffix not in (".md", ".json") or not p.is_file():
                continue
            yield p.relative_to(mem).as_posix(), p


def snapshot(mem_dir) -> dict:
    """{files: {relpath: mtime}, t0}. Cheap: one stat per file of the memory folder."""
    mem = Path(mem_dir)
    files = {}
    for rel, p in _walk(mem):
        try:
            files[rel] = p.stat().st_mtime_ns
        except OSError:
            continue
    titles = MC._index_titles(mem)
    return {"files": files, "titles": titles, "t0": time.time()}


def _title(mem: Path, slug: str, titles: Dict[str, str]) -> str:
    if titles.get(slug):
        return titles[slug]
    try:
        _meta, body = MC._split((mem / "facts" / f"{slug}.md").read_text(encoding="utf-8"))
        first = next((ln.strip() for ln in body.splitlines() if ln.strip()), "")
        return first[:80] or slug
    except OSError:
        return slug


def _someone_elses(mem: Path, rel: str, mtime_ns: int, chat: str) -> bool:
    """A memory another chat or background work wrote while this turn ran (issue 2061, 2026-12-02: the receipt
    listed memories other chats had just saved). Its `source` names its chat ("chat <date> (<first 8 of the id>)");
    one with no source counts as someone else's when a background writer of the brain ran as it changed."""
    try:
        meta = MC._read((mem / rel).read_text(encoding="utf-8"))[0] or {}
    except (OSError, ValueError):
        meta = {}
    src = str(meta.get("source") or "")
    m = re.search(r"\(([0-9A-Za-z_-]{6,})\)\s*$", src) if src.startswith("chat ") else None
    if m and chat:
        return not str(chat).startswith(m.group(1))
    try:
        return bool(MC.background_at(str(mem), mtime_ns / 1e9))
    except Exception:  # noqa: BLE001 - unknown means "this turn's": the old behaviour
        return False


def facts_diff(snap: Optional[dict], mem_dir, chat: str = "") -> List[dict]:
    """Memories saved (new), changed (updated) or forgotten during the turn: [{slug, title, act}]. `chat`: this turn's
    chat id, so a memory another chat wrote meanwhile is not listed as this turn's."""
    if not snap:
        return []
    mem = Path(mem_dir)
    before = {k: v for k, v in snap.get("files", {}).items() if k.startswith("facts/") and k.endswith(".md")}
    now = {}
    for rel, p in _walk(mem):
        if rel.startswith("facts/") and rel.endswith(".md"):
            try:
                now[rel] = p.stat().st_mtime_ns
            except OSError:
                continue
    titles = MC._index_titles(mem)
    out = []
    for rel in sorted(now):
        slug = rel[len("facts/"):-3]
        if (rel not in before or now[rel] != before[rel]) and _someone_elses(mem, rel, now[rel], chat):
            continue
        if rel not in before:
            out.append({"slug": slug, "title": _title(mem, slug, titles), "act": "new"})
        elif now[rel] != before[rel]:
            out.append({"slug": slug, "title": _title(mem, slug, titles), "act": "updated"})
    for rel in sorted(set(before) - set(now)):
        slug = rel[len("facts/"):-3]
        out.append({"slug": slug, "title": (snap.get("titles") or {}).get(slug) or slug, "act": "forgot"})
    return out[:MAX_ITEMS]


# V4.72: folders of the brain that change on their own every turn or hold no knowledge: never proof of a save.
_BRAIN_SKIP = {"memory", "conversations", "runs", "TISA", "node_modules", "__pycache__", "cache", "tmp", "temp",
               "trash", "_trash", "thung-rac"}
_BRAIN_SKIP_LOW = {d.lower() for d in _BRAIN_SKIP}
_BRAIN_EXT = (".md", ".json", ".jsonl", ".txt", ".csv", ".yaml", ".yml", ".html")
_BRAIN_MAX_FILES = 20000
_BRAIN_MAX_S = 2.0


def brain_saved_since(brain_root, t0: float) -> bool:
    """A knowledge file of the brain OUTSIDE `memory/` was written since `t0` (V4.72).

    Owner's screenshot, 16/12/2026: the Content Phễu partner keeps what it learns about the owner in the brain's own
    notebook (`02-kien-thuc/cong-thuc/so-tay-hieu-nguoi-dung.md`) and says "📝 Em đã ghi nhớ: ...", as its skill tells
    it to. Only `memory/` was checked, so every such answer got "trí nhớ của brain này không đổi gì" (9 times in one
    Coach session). A save into the brain is a real save. Bounded walk (file count and time): on a doubt, True, so
    nobody is accused of an empty claim."""
    root = Path(brain_root) if brain_root else None
    if not root or not root.is_dir():
        return False
    t_ns = int(float(t0 or 0) * 1e9)
    seen, start = 0, time.time()
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = [d for d in dirnames if not d.startswith(".") and d.lower() not in _BRAIN_SKIP_LOW]
        for name in filenames:
            if not name.endswith(_BRAIN_EXT):
                continue
            seen += 1
            if seen > _BRAIN_MAX_FILES or time.time() - start > _BRAIN_MAX_S:
                return True
            try:
                if os.stat(os.path.join(dirpath, name)).st_mtime_ns >= t_ns:
                    return True
            except OSError:
                continue
    return False


def changed(snap: Optional[dict], mem_dir, brain_root=None) -> bool:
    """Anything in the brain's memory changed during the turn (files, or a write noted by the memory tools), or, with
    `brain_root` (V4.72), a knowledge file of the brain was saved during the turn."""
    if not snap:
        return True        # no snapshot: cannot tell, so never accuse
    mem = Path(mem_dir)
    now = {}
    for rel, p in _walk(mem):
        try:
            now[rel] = p.stat().st_mtime_ns
        except OSError:
            continue
    if now != snap.get("files", {}):
        return True
    if MC.changed_since(mem, float(snap.get("t0") or 0)):
        return True
    if brain_root is not None:
        try:
            return brain_saved_since(brain_root, float(snap.get("t0") or 0))
        except Exception:  # noqa: BLE001 - cannot tell: never accuse
            return True
    return False


# ── the receipt ───────────────────────────────────────────────────────────────

def receipt_block(items: List[dict], brain_key: str) -> str:
    gon = [{"slug": str(i.get("slug") or "")[:120], "title": str(i.get("title") or "")[:120],
            "act": i.get("act") if i.get("act") in ("new", "updated", "forgot") else "updated"} for i in items]
    data = {"brain": str(brain_key or ""), "items": gon}
    return "<!-- TISA_NHO: " + json.dumps(data, ensure_ascii=False).replace("-->", "- ->") + " -->"


def receipt_text(items: List[dict]) -> str:
    """Plain line under the hidden block: what a channel without the block (or a screen reader) shows."""
    parts = []
    for i in items:
        if i.get("act") == "new":
            parts.append(localefmt.chu("Đã nhớ: ", "Remembered: ") + str(i.get("title") or ""))
        elif i.get("act") == "forgot":
            parts.append(localefmt.chu("Đã quên: ", "Forgot: ") + str(i.get("title") or ""))
        else:
            parts.append(localefmt.chu("Đã cập nhật: ", "Updated: ") + str(i.get("title") or ""))
    return " · ".join(parts)


# ── empty claims ──────────────────────────────────────────────────────────────

def _patterns(text: str):
    lex = lexicon.get(lang_registry.chuan_hoa("") or lang_mod.detect(text or "")[0])
    if lex is not None:
        return lex.MEMORY_CLAIM
    out = []
    for ma in lexicon.ma_list():
        mod = lexicon.get(ma)
        if mod is not None:
            out.extend(mod.MEMORY_CLAIM)
    return tuple(out)


def detect_claim(text: str) -> str:
    """Name of the "I remembered / forgot / revoked it" pattern in an answer, or ""."""
    import background_status as BS   # same normalisation and code stripping as the empty-promise check
    raw = str(text or "")
    if not raw.strip():
        return ""
    norm = BS._norm(BS._INLINE_CODE.sub(" ", BS._CODE_FENCE.sub(" ", raw)))
    for name, pattern in _patterns(raw):
        if pattern.search(norm):
            return name
    return ""


def claim_note() -> str:
    return localefmt.chu(
        "⚠ Câu trả lời trên nói đã nhớ hoặc đã quên, nhưng trí nhớ của brain này không đổi gì. Nhắn lại "
        "\"nhớ giúp: ...\" hoặc \"quên ...\" để làm thật.",
        "⚠ I just said I remembered or forgot something, but this brain's memory did not change. Say \"remember: ...\" "
        "or \"forget ...\" again and I will really do it.")
