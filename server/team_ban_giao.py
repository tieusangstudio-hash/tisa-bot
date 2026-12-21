"""Bàn giao một bước Team khi gói hết lượt GIỮA CHỪNG (V4.91, 21/12/2026).

Chủ hỏi 21/12: Team chuyển gói khi hết lượt, "hay tự bàn giao làm việc đến khi hoàn thành". Trước bản này, bước Làm/Hỗ
trợ đã gọi công cụ rồi mới hết lượt thì không chạy lại được (chạy lại từ đầu có thể gửi, đăng hai lần), việc đứng chờ
chủ bấm Thử lại. Nay bước ghi lại những gì đã làm (tên công cụ, tham số rút gọn, kết quả rút gọn, chữ đã viết) và giao
phần còn lại cho:
- tài khoản khác của cùng gói, hoặc gói khác chạy được ngay (main._team_engine_for), hoặc
- chính gói đó khi có lượt lại (team_retry, bước mới mang khối bàn giao trong lời giao việc).

Hai lớp chống làm trùng: sổ "làm đúng một lần" (once_ledger) trả kết quả cũ cho thao tác ra ngoài đã xong trong cùng
bước, và khối bàn giao dặn model không gọi lại việc đã xong. Module này chỉ có hàm thuần, không đọc ghi kho.
"""
from __future__ import annotations

import json
from typing import Any

MAX_CALLS = 40          # quá số này thì giữ các lần gọi cuối (gần chỗ dừng nhất)
ARGS_MAX = 300
RESULT_MAX = 240
TEXT_MAX = 1200
TEXT_MAX_ALL = 6000     # khối bàn giao gộp nhiều lần vẫn giữ vừa lời giao việc
HEAD = "## BÀN GIAO:"
# Trường của item Codex (không có `input` chuẩn như Claude): chỉ lấy phần nói được việc đã làm.
_CODEX_ARG_KEYS = ("command", "server", "tool", "arguments", "query", "path", "changes")
_CODEX_OUT_KEYS = ("aggregated_output", "result", "output", "error")


def _ngan(v: Any, n: int) -> str:
    if v is None or v == "" or v == {} or v == []:
        return ""
    if not isinstance(v, str):
        try:
            v = json.dumps(v, ensure_ascii=False, sort_keys=True)
        except (TypeError, ValueError):
            v = str(v)
    v = " ".join(v.split())
    return v if len(v) <= n else v[:n - 1] + "…"


class SoBanGiao:
    """Sổ của một lượt bước Team: nghe đúng các sự kiện engine phát ra (như team_runner.ToolTurnOutcome)."""

    def __init__(self):
        self.calls: list = []
        self.text = ""

    def note(self, ev: Any) -> None:
        if not isinstance(ev, dict):
            return
        kind = ev.get("type")
        if kind in ("tool_call", "tool_use"):
            item = ev.get("item") if isinstance(ev.get("item"), dict) else {}
            args = ev.get("input") if ev.get("input") is not None else ev.get("args")
            if args is None and item:
                args = {k: item[k] for k in _CODEX_ARG_KEYS if item.get(k) not in (None, "", [], {})}
            out = ""
            loi = False
            if item:
                out = next((item[k] for k in _CODEX_OUT_KEYS if item.get(k) not in (None, "", [], {})), "")
                loi = str(item.get("status") or "") == "failed" or (item.get("exit_code") not in (None, 0))
            cid = str(ev.get("id") or "")
            row = {"id": cid, "name": _ngan(ev.get("name") or ev.get("tool") or item.get("type") or "?", 80),
                   "args": _ngan(args, ARGS_MAX), "result": _ngan(out, RESULT_MAX), "error": bool(loi)}
            for i, old in enumerate(self.calls):
                if cid and old["id"] == cid:
                    self.calls[i] = row
                    return
            self.calls.append(row)
        elif kind == "tool_result":
            tid = str(ev.get("tool_use_id") or "")
            row = next((c for c in reversed(self.calls) if tid and c["id"] == tid), None)
            if row is None:
                row = next((c for c in reversed(self.calls) if not c["result"]), None)
            if row is not None:
                row["result"] = _ngan(ev.get("content"), RESULT_MAX) or "(xong, không có chữ)"
                row["error"] = bool(ev.get("is_error"))
        elif kind == "text":
            self.text = (self.text + "\n" + str(ev.get("content") or "")).strip()[-TEXT_MAX:]

    @property
    def co_gi(self) -> bool:
        return bool(self.calls)

    def van_ban(self) -> str:
        """Những gì lượt này đã làm, mỗi lần gọi một dòng. "" khi chưa gọi công cụ nào."""
        if not self.calls:
            return ""
        calls = self.calls[-MAX_CALLS:]
        lines = []
        if len(self.calls) > len(calls):
            lines.append(f"(bỏ {len(self.calls) - len(calls)} lần gọi đầu, giữ {len(calls)} lần gần nhất)")
        for i, c in enumerate(calls, 1):
            res = c["result"] or "chưa có kết quả (có thể đã chạy hoặc chưa, kiểm tra trước khi làm lại)"
            mark = "LỖI: " if c["error"] else ""
            lines.append(f"{i}. {c['name']} {c['args']}".rstrip() + f" → {mark}{res}")
        if self.text:
            lines.append(f"Chữ đã viết dở: {self.text}")
        return "\n".join(lines)


def gop(truoc: str, moi: str) -> str:
    """Bàn giao nhiều lần nối nhau (lần trước + lần này), giữ phần cuối khi quá dài."""
    truoc, moi = str(truoc or "").strip(), str(moi or "").strip()
    if truoc and moi:
        text = f"{truoc}\n--- lần làm tiếp sau đó ---\n{moi}"
    else:
        text = truoc or moi
    return text if len(text) <= TEXT_MAX_ALL else "…" + text[-(TEXT_MAX_ALL - 1):]


def khoi(da_lam: str, ly_do: str = "") -> str:
    """Khối thêm vào lời giao việc của lần làm tiếp. "" khi không có gì để bàn giao."""
    da_lam = str(da_lam or "").strip()
    if not da_lam:
        return ""
    why = f" ({ly_do})" if ly_do else ""
    return (f"\n\n{HEAD} bước này đang làm dở thì gói hết lượt{why}\n"
            "Lần chạy trước của CHÍNH bước này đã làm những việc sau, theo thứ tự:\n"
            f"{da_lam}\n"
            "Làm TIẾP phần còn lại, không làm lại từ đầu:\n"
            "- Việc nào ở trên đã có kết quả, không lỗi, thì KHÔNG gọi lại, nhất là gửi tin, đăng bài, bình luận, "
            "tạo đơn, chuyển tiền: gọi lại là người nhận nhận hai lần.\n"
            "- Cần chắc chắn thì đọc lại trạng thái (mở tệp, xem danh sách, xem bài đã đăng) thay vì làm lại.\n"
            "- Việc nào lỗi hoặc chưa có kết quả thì kiểm tra xem đã xong chưa rồi mới làm.\n"
            "- Xong thì trả kết quả của CẢ bước như bình thường, kể cả phần lần trước đã làm.")
