"""One address for TISA BOT's own code and files: git.tisaos.com (0.685.0).

git.tisaos.com answers from GitHub, then GitLab, then a Cloudflare R2 copy, so TISA BOT keeps working when one provider
is down or locks the account. Connections saved before the move, and Store packs built before it, still carry the old
GitHub addresses of TISA BOT's own repositories; `rewrite` turns those into git.tisaos.com ones when a connector starts,
so nothing has to be reinstalled. Other people's GitHub addresses are left alone.
"""
import re

BASE = "https://git.tisaos.com"
_PREFIXES = (
    ("https://raw.githubusercontent.com/blogminhquy/tisa-os/main/", BASE + "/tisa-os/raw/"),
    ("https://raw.githubusercontent.com/blogminhquy/tisa-store/main/", BASE + "/tisa-store/raw/"),
)
_TAG_ARCHIVE = re.compile(r"https://codeload\.github\.com/blogminhquy/(tisa-[a-z0-9-]+)/tar\.gz/refs/tags/"
                          r"(v?[0-9A-Za-z._-]+)")


def rewrite(value):
    """`value` with every old GitHub address of a TISA BOT repository replaced; anything else comes back unchanged."""
    # TISA BOT (gộp Javis 0.704.1): mã và Store của TISA BOT ở GitHub tieusangstudio-hash, không có
    # git.tisaos.com. Giữ nguyên mọi địa chỉ.
    return value
    if not isinstance(value, str) or "github" not in value:
        return value
    for old, new in _PREFIXES:
        value = value.replace(old, new)
    return _TAG_ARCHIVE.sub(lambda m: f"{BASE}/{m.group(1)}/archive/{m.group(2)}.tar.gz", value)
