"""Gọn phần khởi động của một phiên Claude Code (V4.74, chủ duyệt bản yêu cầu "Giảm token ngữ cảnh khởi động", 17/12/2026).

Mỗi lượt gọi model của Claude Code gửi lại phần cố định: lời dặn hệ thống, schema công cụ, danh sách skill, CLAUDE.md.
Đo bằng `claude -p /context` trong bộ não Brain Default ngày 17/12/2026:

    công cụ hệ thống 23.400 token  (riêng Artifact/ArtifactComments/ArtifactData 12.200)
    danh sách skill   9.800 token  (545 skill trong .claude/skills, Claude Code cắt theo ngân sách)
    CLAUDE.md + bộ nhớ 4.000, lời dặn hệ thống của Claude Code 3.800, hướng dẫn MCP 2.000

Một vòng việc agentic gọi model hàng chục lần, mỗi lần đọc lại toàn bộ phần đó. Mô-đun này bớt phần không dùng:

1. Công cụ Claude Code mà TISA BOT không bao giờ dùng (hẹn giờ trong phiên, worktree, nhóm agent của Claude Code,
   Workflow của Claude Code...) bị chặn ở mọi phiên. Bộ Artifact (trang của claude.ai) chỉ giữ ở chat của chủ,
   Telegram và bot; Đội Quân, việc nền, vòng học, chấm điểm... thì bỏ.
2. Vòng học chỉ đọc (learn.py) chỉ có Read/Glob/Grep và không có danh sách skill: lời dặn của nó đã kèm skill cần biết.
3. Việc nền Kanban và việc Đội Quân chỉ thấy các skill hợp với việc (skill việc chỉ định, skill có tên trong lời việc,
   skill khớp chữ của việc). Skill router của TISA đã có trong lời dặn hệ thống (kèm cách nạp: tisa_use_skill hoặc
   đường dẫn SKILL.md), nên không liệt kê lại lần hai. Đây là bộ lọc NGỮ CẢNH, không phải khóa: tệp skill vẫn trên
   đĩa, AI đọc được khi cần.

Công tắc: settings.json `toi_uu_token` {"gon_cong_cu", "skill_theo_viec"} (mặc định bật), hoặc env TISA_TOI_UU_TOKEN=0
tắt hết. Lớp này bọc `ClaudeSDK._options` từ bên ngoài như claude_secret_hook: claude_sdk_engine.py giữ nguyên.
"""
from __future__ import annotations

import os
import re
import sys
import unicodedata
from pathlib import Path

_MARK = "_tisa_gon_khoi_dong"

# Công cụ Claude Code TISA BOT không dùng ở phiên nào. Hẹn giờ trong phiên chết theo phiên (xem reminders.CONG_CU_HEN_TAM),
# TISA có lịch riêng; quy trình, nhóm agent, worktree, thông báo app là của ứng dụng Claude Code, không phải của TISA.
CHAN_LUON = ("Workflow", "CronCreate", "CronDelete", "CronList", "ScheduleWakeup", "RemoteTrigger",
             "EnterWorktree", "ExitWorktree", "ReportFindings", "PushNotification", "DesignSync", "McpTaskCheck",
             "NotebookEdit")
# KHÔNG chặn SendMessage / ListAgents: chat của chủ dùng chúng để giao tiếp trợ lý con (Agent) sau khi phiên bị ngắt
# (đo 17/12/2026: 50 lần SendMessage, 7 lần ListAgents trong transcript của Brain Default).
# Bộ Artifact (bảng/trang của claude.ai): 12.200 token. Skill Đội Quân dq-tao-anh-javis tải ảnh lên bảng giao việc bằng nó.
CHAN_ARTIFACT = ("Artifact", "ArtifactComments", "ArtifactData")
# Phiên giữ Artifact: chat của chủ, Telegram, bot. Đo 17/12/2026 trên mọi transcript TISA của máy chủ: chưa phiên nào
# gọi Artifact, skill dq-tao-anh-javis (bản gốc Javis) cũng chưa chạy lần nào. Đội Quân và việc nền bỏ nó (12.200 token
# mỗi lượt gọi model). `toi_uu_token.giu_artifact: false` bỏ luôn ở chat; `artifact_doi_quan: true` trả lại cho Đội Quân.
_GIU_ARTIFACT = ("chat", "telegram", "bot")
CHI_DOC_TIM = ["Read", "Glob", "Grep"]
SKILL_TOI_DA = 80
SKILL_KHOP_TOI_DA = 15
_TEN_SKILL_HOP_LE = re.compile(r"^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$")


def cai_dat() -> dict:
    """Công tắc theo settings.json `toi_uu_token` (gon_cong_cu, skill_theo_viec, giu_artifact, artifact_doi_quan;
    `bat: false` tắt hết); env TISA_TOI_UU_TOKEN=0 tắt hết."""
    out = {"gon_cong_cu": True, "skill_theo_viec": True, "giu_artifact": True, "artifact_doi_quan": False}
    if str(os.environ.get("TISA_TOI_UU_TOKEN") or "").strip() == "0":
        return {k: False for k in out}
    try:
        import config
        t = (config.read_settings() or {}).get("toi_uu_token") or {}
        if isinstance(t, dict):
            if t.get("bat") is False:
                return {k: False for k in out}
            for k in out:
                if k in t:
                    out[k] = bool(t[k])
    except Exception:  # noqa: BLE001 - đọc hỏng thì giữ mặc định
        pass
    return out


def cong_cu_chan(tag: str, giu_artifact: bool = True, artifact_doi_quan: bool = False) -> list:
    """Danh sách công cụ Claude Code chặn cho phiên có `tag` này."""
    t = str(tag or "").lower()
    ds = list(CHAN_LUON)
    giu = (giu_artifact and t.startswith(_GIU_ARTIFACT)) or (artifact_doi_quan and t.startswith("team"))
    if not giu:
        ds += list(CHAN_ARTIFACT)
    return ds


def _ascii(s: str) -> str:
    s = unicodedata.normalize("NFD", str(s or "").lower()).replace("đ", "d")
    return "".join(c for c in s if unicodedata.category(c) != "Mn")


_TU_RE = re.compile(r"[a-z0-9]{3,}")
_TU_BO = frozenset("cac cua cho voi khi nay mot nhung duoc trong ngoai theo hoac va the thi neu lam viec skill dung "
                   "the and for with from this that into your you are not use when what how".split())


def _tu(s: str) -> set:
    return {w for w in _TU_RE.findall(_ascii(s)) if w not in _TU_BO}


def _skill_nguoi_dung() -> list:
    """Skill riêng của máy (~/.claude/skills): Claude Code cũng nạp chúng."""
    out = []
    try:
        import skill_router
        base = Path.home() / ".claude" / "skills"
        for d in sorted(base.iterdir()) if base.is_dir() else []:
            smd = d / "SKILL.md"
            if smd.is_file():
                m = skill_router._meta_of(smd)
                out.append({"slug": d.name, "name": m.get("name") or d.name, "description": m.get("description") or ""})
    except Exception:  # noqa: BLE001
        pass
    return out


def _co_tools() -> bool:
    """Bản `claude` trên máy có cờ --tools không (máy học viên có thể còn bản cũ: cờ lạ làm hỏng cả lượt)."""
    try:
        import claude_cli
        return claude_cli.co_co("--tools")
    except Exception:  # noqa: BLE001
        return False


def _skill_plugin(root) -> list:
    """Tên skill (`plugin:skill`) của các plugin Claude Code đang bật (máy hoặc bộ não) VÀ đã cài. TISA không đọc được
    chúng trong danh sách skill của mình, nên luôn giữ chúng trong danh sách lọc, kẻo bị ẩn mất."""
    import json
    bat = set()
    for f in (Path.home() / ".claude" / "settings.json", Path(root) / ".claude" / "settings.json",
              Path(root) / ".claude" / "settings.local.json"):
        try:
            ep = (json.loads(f.read_text(encoding="utf-8")) or {}).get("enabledPlugins") or {}
        except Exception:  # noqa: BLE001
            continue
        if isinstance(ep, dict):
            bat |= {k for k, v in ep.items() if v}
        elif isinstance(ep, list):
            bat |= {str(k) for k in ep}
    if not bat:
        return []
    out = []
    try:
        cai = json.loads((Path.home() / ".claude" / "plugins" / "installed_plugins.json").read_text(encoding="utf-8"))
        cai = cai.get("plugins", cai) if isinstance(cai, dict) else {}
    except Exception:  # noqa: BLE001
        cai = {}
    for khoa in sorted(bat):
        ten = khoa.split("@", 1)[0]
        ban = cai.get(khoa) or []
        for b in (ban if isinstance(ban, list) else [ban]):
            goc = Path(str((b or {}).get("installPath") or ""))
            try:
                for d in sorted((goc / "skills").iterdir()) if (goc / "skills").is_dir() else []:
                    if (d / "SKILL.md").is_file():
                        out.append(f"{ten}:{d.name}")
            except OSError:
                pass
    return out


_BO_NHO_SKILL: dict = {}
_BO_NHO_GIAY = 300


def _metas(root) -> list:
    """Danh sách skill bật của bộ não + skill máy, nhớ 5 phút (đọc 545 tệp SKILL.md mỗi lần là chậm)."""
    import time
    k = str(root)
    hit = _BO_NHO_SKILL.get(k)
    if hit and time.time() - hit[0] < _BO_NHO_GIAY:
        return hit[1]
    import skill_router
    metas = [m for m in skill_router.list_skills(root) if m.get("enabled", True)] + _skill_nguoi_dung()
    _BO_NHO_SKILL[k] = (time.time(), metas)
    return metas


def chon_skill(root, *van_ban: str, bat_buoc=()) -> list:
    """Danh sách skill Claude Code được thấy cho một việc: skill việc chỉ định + skill có tên trong lời việc + tối đa
    SKILL_KHOP_TOI_DA skill khớp chữ nhiều nhất (không khớp gì thì 10 skill đầu của router TISA). Trả [] nếu không đọc
    được skill nào (người gọi khi đó KHÔNG lọc)."""
    try:
        import skill_router
        metas = _metas(root)
    except Exception as e:  # noqa: BLE001
        print(f"[gon khoi dong] doc skill: {type(e).__name__}: {e}", file=sys.stderr)
        return []
    if not metas:
        return []
    co = {m["slug"] for m in metas}
    chu = " ".join(str(x or "") for x in van_ban)
    chu_thuong = chu.lower()
    chon: list = []

    def them(slug):
        if slug in co and slug not in chon and _TEN_SKILL_HOP_LE.match(slug):
            chon.append(slug)
    for s in bat_buoc or ():
        them(str(s or "").strip())
    for s in _skill_plugin(root):                      # skill plugin: luôn giữ (TISA không chấm được chúng)
        if s not in chon and _TEN_SKILL_HOP_LE.match(s):
            chon.append(s)
    for m in metas:                                    # tên skill có trong lời việc (vd "dùng skill ts-landing-page")
        if m["slug"].lower() in chu_thuong:
            them(m["slug"])
    tu_viec = _tu(chu)
    if tu_viec:
        diem = []
        for m in metas:
            if m["slug"] in chon:
                continue
            tu_sk = _tu(m["slug"].replace("-", " ") + " " + str(m.get("name") or "") + " " + str(m.get("description") or "")[:600])
            n = len(tu_viec & tu_sk)
            if n >= 2:
                diem.append((-n, m["slug"]))
        for _d, slug in sorted(diem)[:SKILL_KHOP_TOI_DA]:
            them(slug)
    if not chon:
        # Không skill nào khớp: giữ vài skill đầu của router TISA (ghim/hay dùng) thay vì để Claude Code liệt kê hết.
        # Bình thường KHÔNG thêm chúng: lời dặn hệ thống của TISA đã in sẵn danh sách router kèm mô tả, liệt kê lại
        # trong danh sách skill của Claude Code là trả hai lần cho cùng một thứ.
        try:
            giu, _cat = skill_router.cat_theo_ngan_sach(skill_router.xep_theo_uu_tien(
                skill_router.list_enabled_meta(root), root), so_max=10)
            for m in giu:
                them(m.get("slug") or "")
        except Exception:  # noqa: BLE001
            pass
    return chon[:SKILL_TOI_DA]


def add_to_options(engine, opts):
    cd = cai_dat()
    tag = str(getattr(engine, "tag", "") or "")
    if cd["gon_cong_cu"]:
        try:
            deny = list(getattr(opts, "disallowed_tools", None) or [])
            if "*" not in deny:                        # đường không công cụ đã chặn hết
                for t in cong_cu_chan(tag, cd["giu_artifact"], cd["artifact_doi_quan"]):
                    if t not in deny:
                        deny.append(t)
                opts.disallowed_tools = deny
            if getattr(engine, "tisa_chi_doc_tim", False) and hasattr(opts, "tools") and _co_tools():
                opts.tools = list(CHI_DOC_TIM)
                if hasattr(opts, "skills"):
                    opts.skills = []                   # lời dặn vòng học đã kèm danh sách skill nó cần
        except Exception as e:  # noqa: BLE001 - không bao giờ làm hỏng lượt
            print(f"[gon khoi dong] cong cu: {type(e).__name__}: {e}", file=sys.stderr)
    chon = getattr(engine, "tisa_skills_chon", None)
    # Chỉ ở phiên không có danh sách trắng công cụ, hoặc danh sách đó vốn cho Skill: SDK thêm Skill(tên) vào allowedTools,
    # không được để bộ lọc ngữ cảnh này thành đường mở thêm quyền cho một việc chạy dưới mức Toàn quyền.
    trang = getattr(engine, "allowed_tools", None)
    cho_skill = not trang or "Skill" in trang
    if cd["skill_theo_viec"] and chon and cho_skill and hasattr(opts, "skills") and getattr(opts, "skills", None) is None:
        try:
            opts.skills = [s for s in chon if _TEN_SKILL_HOP_LE.match(str(s))]
        except Exception as e:  # noqa: BLE001
            print(f"[gon khoi dong] skill: {type(e).__name__}: {e}", file=sys.stderr)
    return opts


def install() -> bool:
    """Bọc ClaudeSDK._options một lần (idempotent)."""
    import claude_sdk_engine as eng
    cls = eng.ClaudeSDK
    f = cls._options
    while f is not None:
        if getattr(f, _MARK, False):
            return True
        f = getattr(f, "__wrapped__", None)
    original = cls._options

    def _options(self):
        opts = original(self)
        if getattr(self, "trial_profile", None) is not None:
            return opts
        return add_to_options(self, opts)

    setattr(_options, _MARK, True)
    _options.__wrapped__ = original
    cls._options = _options
    return True
