#!/bin/bash
# BỘ CÀI TISA ĐẠO DIỄN EDIT VIDEO — macOS
# Trong TISA BOT: cộng sự Video Chuyên Gia tự chạy lần đầu. Tay: bash cai-dat-mac.sh [--claude] [--kiem]
#   --claude   chép các skill vào ~/.claude/skills (Claude Code / Claude Desktop)
#   --kiem     chỉ kiểm tra, không cài gì
# Cài vào ~/.tisa-dao-dien: Python riêng (venv) + thư viện, Node.js (nếu máy chưa có), thư viện Remotion cho graphic gốc.
# Không cần quyền quản trị, không đụng Python/Node có sẵn của máy.
set -u
SK="$(cd "$(dirname "$0")/../.." && pwd)"   # thư mục skills/ chứa tisa-dao-dien-edit và các tisa-edit-XX
NHA="$HOME/.tisa-dao-dien"
CLAUDE=0; TISABOT=0; KIEM=0
for a in "$@"; do case "$a" in --claude) CLAUDE=1;; --tisabot) TISABOT=1;; --kiem) KIEM=1;; esac; done
xanh() { printf "\033[32m%s\033[0m\n" "$1"; }; vang() { printf "\033[33m%s\033[0m\n" "$1"; }; do_() { printf "\033[31m%s\033[0m\n" "$1"; }
mkdir -p "$NHA"

echo "== 1/5 Python =="
PY=""
for c in python3.12 python3.11 python3.13 python3.10 python3.9 python3; do
  if command -v $c >/dev/null 2>&1 && $c -c 'import sys; sys.exit(0 if sys.version_info >= (3, 9) else 1)' 2>/dev/null; then PY=$(command -v $c); break; fi
done
if [ -z "$PY" ]; then
  do_ "Máy chưa có Python 3.9 trở lên. Tải tại https://www.python.org/downloads/macos/ (bấm Download, cài như app), rồi chạy lại bộ cài."
  exit 1
fi
xanh "Python: $PY ($($PY --version 2>&1))"
VPY="$NHA/venv/bin/python"
if [ $KIEM -eq 0 ]; then
  [ -x "$VPY" ] || "$PY" -m venv "$NHA/venv" || { do_ "Không tạo được môi trường Python."; exit 1; }
  echo "Cài thư viện (lần đầu 2-5 phút)…"
  "$VPY" -m pip install -q --disable-pip-version-check -U pip
  "$VPY" -m pip install -q --disable-pip-version-check pillow numpy imageio-ffmpeg onnxruntime opencv-python-headless faster-whisper soundfile \
    || vang "Có thư viện cài lỗi — chạy lại bộ cài khi có mạng ổn định."
fi

echo "== 2/5 ffmpeg =="
if command -v ffmpeg >/dev/null 2>&1; then xanh "ffmpeg: $(command -v ffmpeg)"
elif [ -x "$VPY" ] && "$VPY" -c "import imageio_ffmpeg" 2>/dev/null; then xanh "ffmpeg: dùng bản kèm thư viện imageio-ffmpeg"
else vang "Chưa có ffmpeg (bộ cài sẽ lấy qua thư viện imageio-ffmpeg khi cài)."; fi

echo "== 3/5 Node.js (vẽ motion graphic gốc bằng Remotion) =="
NODE=""
if command -v node >/dev/null 2>&1 && node -e 'process.exit(+process.versions.node.split(".")[0] >= 18 ? 0 : 1)'; then NODE=$(command -v node)
elif [ -x "$NHA/node/bin/node" ]; then NODE="$NHA/node/bin/node"; fi
if [ -z "$NODE" ] && [ $KIEM -eq 0 ]; then
  ARCH=$(uname -m); [ "$ARCH" = "arm64" ] || ARCH="x64"
  TEN=$(curl -fsSL https://nodejs.org/dist/latest-v22.x/SHASUMS256.txt | grep -o "node-v22[0-9.]*-darwin-$ARCH.tar.gz" | head -1)
  if [ -n "$TEN" ]; then
    echo "Tải $TEN từ nodejs.org…"
    curl -fsSL "https://nodejs.org/dist/latest-v22.x/$TEN" -o "$NHA/node.tgz" && rm -rf "$NHA/node" && mkdir -p "$NHA/node" \
      && tar -xzf "$NHA/node.tgz" -C "$NHA/node" --strip-components 1 && rm -f "$NHA/node.tgz" && NODE="$NHA/node/bin/node"
  fi
fi
if [ -n "$NODE" ]; then xanh "Node: $NODE ($($NODE --version))"; else vang "Không có Node.js: vẫn dựng được, graphic dùng bản vẽ sẵn thay cho motion graphic gốc."; fi

echo "== 4/5 Thư viện Remotion =="
MO="$SK/tisa-dao-dien-edit/motion"
if [ -n "$NODE" ] && [ $KIEM -eq 0 ] && [ ! -d "$MO/node_modules/remotion" ]; then
  NPM="$(dirname "$NODE")/npm"; [ -x "$NPM" ] || NPM=$(command -v npm)
  (cd "$MO" && PATH="$(dirname "$NODE"):$PATH" "$NPM" install --no-audit --no-fund --loglevel=error) || vang "npm install lỗi — chạy lại khi có mạng."
fi
[ -d "$MO/node_modules/remotion" ] && xanh "Remotion: sẵn sàng" || vang "Remotion: chưa cài"

echo "== 5/5 Kiểm tra =="
[ -x "$VPY" ] && "$VPY" "$SK/tisa-dao-dien-edit/scripts/moi_truong.py" || vang "Chưa có Python riêng — chạy bộ cài không kèm --kiem."

if [ $CLAUDE -eq 1 ] && [ $KIEM -eq 0 ]; then
  mkdir -p "$HOME/.claude/skills"
  for d in "$SK"/*/; do n=$(basename "$d"); rm -rf "$HOME/.claude/skills/$n"; ln -s "$SK/$n" "$HOME/.claude/skills/$n"; done
  xanh "Đã nối $(ls -d "$SK"/*/ | wc -l | tr -d ' ') skill vào ~/.claude/skills (giữ thư mục bộ cài này, đừng xoá)."
fi
echo
xanh "XONG. Mở trợ lý AI và gõ: Bắt đầu"
echo "Python cho skill: $VPY"
