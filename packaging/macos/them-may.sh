#!/bin/bash
# ============================================================
# TISA BOT - them mot may Mac vao Nhieu may bang MOT lenh (V5.11)
#
#   curl -fsSL https://raw.githubusercontent.com/tieusangstudio-hash/tisa-bot/main/packaging/macos/them-may.sh | bash -s -- '<loi moi>'
#
# Lenh nay lay o may chinh: He thong -> Nhieu may -> Them may. Loi moi dung mot lan, het han sau 15 phut:
#   https://dia-chi-tram#MA_GHEP.KHOA_CUA_LAN_GHEP
# Lam lan luot, khong hoi gi them:
#   1. dung ma ghep NGAY (cai dat co the lau hon 15 phut), cat ket qua vao ~/.tisa/them-may (chi chu may doc duoc);
#   2. cai TISA BOT bang bootstrap.sh, co roi thi cap nhat len ban moi nhat;
#   3. dat tep cho-ghep.json cho TISA BOT tu tai va nhan cai dat, khoa API, ket noi; bo nao ve tiep o che do nen;
#   4. mo TISA BOT, vao thang.
# Dut giua chung thi chay lai DUNG lenh cu la lam tiep.
# Ca tep nam trong ham chinh(): lenh doc tep nay tu ong dan, chuong trinh con doc nham vao ong la mat phan con lai.
# ============================================================
set -u

chinh() {
  local MOI="${1:-}"
  local NGUON="${TISA_NGUON_CAI:-https://raw.githubusercontent.com/tieusangstudio-hash/tisa-bot/main/packaging}"
  PORT="${TISA_PORT:-7777}"
  X=$'\033[0;36m'; L=$'\033[0;32m'; V=$'\033[0;33m'; D=$'\033[0;31m'; N=$'\033[0m'
  [ -t 1 ] || { X=""; L=""; V=""; D=""; N=""; }

  if [ "$(uname -s)" != "Darwin" ]; then
    chet "Lệnh này dành cho máy Mac. Máy Linux: cài TISA BOT như thường, mở Hệ thống, Nhiều máy rồi dán lệnh này vào ô nhận."
  fi
  MOI="$(printf '%s' "$MOI" | tr -d ' \r\n\t')"
  TRAM="${MOI%%#*}"; TRAM="${TRAM%/}"
  local duoi="${MOI##*#}"
  MA="$(printf '%s' "${duoi%%.*}" | tr -cd 'A-Za-z0-9' | tr 'a-z' 'A-Z')"
  KHOA_MOI="${duoi##*.}"
  case "$TRAM" in https://*|http://127.0.0.1:*) ;; *) chet "Lệnh bị thiếu. Quay lại máy chính, bấm Chép rồi dán lại nguyên dòng." ;; esac
  if [ "${#MA}" -ne 8 ] || [ "${#KHOA_MOI}" -ne 26 ]; then chet "Lệnh bị thiếu. Quay lại máy chính, bấm Chép rồi dán lại nguyên dòng."; fi

  local plist="$HOME/Library/LaunchAgents/com.tisa.os.plist" wd=""
  THU_MUC="${TISA_HOME:-$HOME/TISABot}"
  if [ -z "${TISA_HOME:-}" ] && [ -f "$plist" ]; then
    wd="$(/usr/libexec/PlistBuddy -c 'Print :WorkingDirectory' "$plist" 2>/dev/null || true)"
    [ -n "$wd" ] && [ -d "${wd%/server}/.git" ] && THU_MUC="${wd%/server}"
  fi
  TRANG_THAI="$THU_MUC/server"
  if [ -f "$plist" ]; then
    wd="$(/usr/libexec/PlistBuddy -c 'Print :EnvironmentVariables:TISA_STATE_DIR' "$plist" 2>/dev/null || true)"
    [ -n "$wd" ] && [ -d "$wd" ] && TRANG_THAI="$wd"
  fi

  echo ""
  echo "  ${X}Thêm máy này vào TISA BOT${N}"
  echo "  Không cần làm gì thêm, cứ để cửa sổ này mở."
  echo ""

  local sach="$TRANG_THAI/nhieu-may/cau-hinh.json"
  if [ -f "$sach" ] && grep -Eq '"bat": *true' "$sach"; then
    chet "Máy này đã ở trong Nhiều máy rồi, không cần thêm nữa. Muốn chuyển sang nhóm khác thì mở TISA BOT, Hệ thống, Nhiều máy, bấm Tách máy này ra."
  fi
  if [ "$(df -Pk "$HOME" | awk 'NR==2{print int($4/1048576)}')" -lt 8 ]; then
    chet "Máy còn dưới 8 GB trống, chưa đủ chỗ. Dọn bớt rồi chạy lại lệnh."
  fi
  command -v caffeinate >/dev/null 2>&1 && { caffeinate -i -w $$ >/dev/null 2>&1 & }

  SO="$HOME/.tisa/them-may"
  mkdir -p "$SO" && chmod 700 "$HOME/.tisa/them-may"
  GHI="$SO/cai.log"; TIEN="$SO/tien-do"
  : > "$GHI"; echo "Đang chuẩn bị" > "$TIEN"
  local so_ghep="$SO/ghep-$MA"

  # ---- 1. dung ma ghep
  buoc 1 "Nối với máy chính"
  if [ -f "$so_ghep" ]; then
    # shellcheck disable=SC1090
    . "$so_ghep"
  else
    local ten tra
    ten="$( (scutil --get ComputerName 2>/dev/null || hostname) | tr -d '"\\\000-\037' | cut -c1-50)"
    tra="$(goi POST /ghep "{\"ma\":\"$MA\",\"ten\":\"$ten\",\"he\":\"mac\",\"ban\":\"Đang chuẩn bị\"}" "")" || chet "Không nối được với máy chính. Kiểm tra mạng rồi chạy lại lệnh."
    MAY_ID="$(o "$tra" may_id)"; KHOA_MAY="$(o "$tra" khoa)"; GOI="$(o "$tra" goi)"
    if [ -z "$MAY_ID" ] || [ -z "$KHOA_MAY" ] || [ -z "$GOI" ]; then
      chet "$(o "$tra" loi | sed 's/Tạo mã mới ở máy chính\.//') Lệnh chỉ dùng được một lần trong 15 phút. Ở máy chính bấm Thêm máy lấy lệnh mới."
    fi
    THE="$(LC_ALL=C tr -dc 'A-Za-z0-9' < /dev/urandom | head -c 40)"
    TEN_MAY="$ten"
    ( umask 077; { printf 'MAY_ID=%q\nKHOA_MAY=%q\nGOI=%q\nTHE=%q\nTEN_MAY=%q\n' "$MAY_ID" "$KHOA_MAY" "$GOI" "$THE" "$TEN_MAY"; } > "$so_ghep" )
  fi
  xong "Đã nối"
  bao_nhip &
  NHIP_PID=$!
  trap thoi_nhip EXIT

  # ---- 2. cai hoac cap nhat TISA BOT
  if [ -d "$THU_MUC/.git" ] && [ -x "$THU_MUC/.venv/bin/python" ]; then
    buoc 2 "Cập nhật TISA BOT trên máy này"
    cap_nhat
  else
    buoc 2 "Cài TISA BOT (khoảng 5 đến 15 phút)"
    cai_moi "$NGUON"
    TRANG_THAI="$THU_MUC/server"
  fi
  cho_may_chu || chet "TISA BOT chưa chạy lên được. Chạy lại đúng lệnh này để làm tiếp. Nhật ký: $GHI"
  xong "TISA BOT đang chạy"

  # ---- 3. nhan cai dat
  buoc 3 "Nhận cài đặt, khóa API, kết nối từ máy chính"
  [ -f "$THU_MUC/server/tisa_them_may.py" ] || chet "Bản TISA BOT trên máy này chưa hỗ trợ lệnh thêm máy. Mở TISA BOT, bấm Cập nhật rồi chạy lại đúng lệnh này."
  mkdir -p "$TRANG_THAI/nhieu-may"
  ( umask 077; printf '{"tram":"%s","may_id":"%s","khoa":"%s","goi":"%s","khoa_moi":"%s","ten":"%s","the":"%s"}' \
      "$TRAM" "$MAY_ID" "$KHOA_MAY" "$GOI" "$KHOA_MOI" "$TEN_MAY" "$THE" > "$TRANG_THAI/nhieu-may/cho-ghep.tam" )
  mv "$TRANG_THAI/nhieu-may/cho-ghep.tam" "$TRANG_THAI/nhieu-may/cho-ghep.json"
  thoi_nhip
  curl -s -m 20 -X POST "http://127.0.0.1:$PORT/tisa-nhieu-may/nhan/tu-ghep" >/dev/null 2>&1
  local tra gd cu="" im=0
  while :; do
    tra="$(curl -s -m 8 "http://127.0.0.1:$PORT/tisa-nhieu-may/nhan/tu-ghep" 2>/dev/null)"
    gd="$(o "$tra" gd)"
    case "$gd" in
      xong) break ;;
      loi) dong ""; chet "$(o "$tra" loi) Chạy lại đúng lệnh này để làm tiếp." ;;
      khong_co) im=$((im + 1)); [ "$im" -gt 40 ] && chet "Chưa nhận được cài đặt. Chạy lại đúng lệnh này để làm tiếp." ;;
      "") im=$((im + 1)); [ "$im" -gt 200 ] && chet "TISA BOT chưa lên lại. Chạy lại đúng lệnh này để làm tiếp."; dong "Đang khởi động lại TISA BOT..." ;;
      *) im=0; cu="$(o "$tra" chu)"; dong "$cu $(so "$tra" phan_tram)%" ;;
    esac
    sleep 3
  done
  dong ""
  xong "Đã nhận đủ cài đặt"

  # ---- 4. mo
  rm -f "$so_ghep" "$TIEN"
  open "http://127.0.0.1:$PORT/tisa-nhieu-may/nhan/vao?the=$THE" >/dev/null 2>&1
  echo ""
  echo "  ${L}XONG. TISA BOT vừa mở trong trình duyệt.${N}"
  echo "  Bộ não đang về tiếp ở chế độ nền: cộng sự, kỹ năng, trí nhớ về trước, kết quả cũ về sau."
  echo "  Chỉ còn một việc làm tay: đăng nhập Claude, ChatGPT một lần trên máy này."
  echo "  Đóng cửa sổ này được rồi."
  echo ""
  bieu_tuong
}

# ---------------------------------------------------------------- ham phu
buoc() { echo "  ${X}[$1/3]${N} $2"; }
xong() { echo "        ${L}Xong${N}  $1"; }
dong() { [ -t 1 ] && printf '\r\033[K        %s' "$1" || { [ -n "$1" ] && [ "$1" != "${DONG_CU:-}" ] && echo "        $1"; DONG_CU="$1"; }; return 0; }
chet() { echo ""; echo "  ${D:-}[!]${N:-} $1"; echo ""; exit 1; }
# Lay mot o chu / o so trong JSON. May Mac moi chua co python nen dung sed. Tram va TISA BOT tra JSON mot dong.
o() { printf '%s' "$1" | sed -n 's/.*"'"$2"'": *"\([^"]*\)".*/\1/p' | head -1; }
so() { printf '%s' "$1" | sed -n 's/.*"'"$2"'": *\([0-9]*\).*/\1/p' | head -1; }

goi() {   # goi <method> <duong> <than> <xac thuc> : in cau tra loi, ke ca khi Tram bao loi (4xx)
  local h=(-H "Content-Type: application/json" -H "User-Agent: tisa-bot")
  [ -n "$4" ] && h+=(-H "Authorization: Bearer $4")
  curl -s -m 30 --retry 3 --retry-connrefused -X "$1" "${h[@]}" --data-binary "$3" "$TRAM/_tram/api$2"
}

bao_nhip() {   # may chinh thay tien do cua may nay
  local ban
  while :; do
    ban="$(cat "$TIEN" 2>/dev/null | cut -c1-30)"
    goi POST /nhip "{\"dia_chi\":\"\",\"ban\":\"${ban:-Đang cài TISA BOT}\",\"he\":\"mac\",\"ten\":\"$TEN_MAY\"}" "$MAY_ID.$KHOA_MAY" >/dev/null 2>&1
    sleep 10
  done
}

thoi_nhip() { [ -n "${NHIP_PID:-}" ] && { kill "$NHIP_PID"; wait "$NHIP_PID"; } 2>/dev/null; NHIP_PID=""; return 0; }

khoe() { curl -sf -m 3 -o /dev/null "http://127.0.0.1:$PORT/health"; }

cho_may_chu() {
  local i
  for i in $(seq 1 90); do
    khoe && return 0
    [ "$i" = "20" ] && [ -x "$THU_MUC/.venv/bin/python" ] && TISA_KHONG_MO=1 TISA_PORT="$PORT" bash "$THU_MUC/bin/tisa-autostart.sh" install >>"$GHI" 2>&1 </dev/null
    sleep 2
  done
  return 1
}

cap_nhat() {
  local cu moi
  cu="$(git -C "$THU_MUC" rev-parse HEAD 2>/dev/null)"
  moi="$(git ls-remote "${TISA_REPO:-https://github.com/tieusangstudio-hash/tisa-bot.git}" refs/heads/main 2>/dev/null | cut -f1)"
  if [ -n "$moi" ] && [ "$cu" != "$moi" ] && ! git -C "$THU_MUC" merge-base --is-ancestor "$moi" HEAD 2>/dev/null; then
    echo "Đang cập nhật TISA BOT" > "$TIEN"
    ( cd "$THU_MUC" && .venv/bin/python server/updater.py --old-sha "$cu" --old-version "$(cat VERSION 2>/dev/null)" --port "$PORT" ) >>"$GHI" 2>&1 </dev/null \
      || echo "        ${V}Chưa cập nhật được, dùng bản đang có.${N}"
  fi
}

cai_moi() {
  local tam ma pt d
  tam="$(mktemp -d)"
  curl -fsSL "$1/macos/bootstrap.sh" -o "$tam/bootstrap.sh" || chet "Không tải được bộ cài. Kiểm tra mạng rồi chạy lại lệnh."
  echo "Đang cài TISA BOT" > "$TIEN"
  # Man hinh chi hien cac moc chinh, toan bo chu cua bo cai nam trong cai.log.
  TISA_KHONG_MO=1 TISA_HOME="$THU_MUC" TISA_PORT="$PORT" bash "$tam/bootstrap.sh" </dev/null 2>&1 | while IFS= read -r d; do
    printf '%s\n' "$d" >> "$GHI"
    pt=""
    case "$d" in
      *"[A]"*) pt=5; dong "Kiểm tra Git..." ;;
      *"Command Line Tools"*"Install"*) dong ""; echo "        ${V}macOS đang hỏi cài Command Line Tools: bấm Install (Cài đặt). Tải khoảng 5 đến 15 phút.${N}" ;;
      *"[B]"*) pt=20; dong "Kiểm tra Python..." ;;
      *"[C]"*) pt=30; dong "Đang tải TISA BOT..." ;;
      *"[D]"*) pt=45; dong "Đang cài các phần AI và thư viện, bước này lâu nhất..." ;;
      *"auto-start"*) pt=95; dong "Đang bật TISA BOT..." ;;
      *"[LOI]"*) dong ""; echo "        ${D}$(printf '%s' "$d" | sed $'s/\033\\[[0-9;]*m//g; s/^ *//')${N}" ;;
    esac
    [ -n "$pt" ] && echo "Đang cài TISA BOT $pt%" > "$TIEN"
  done
  ma="${PIPESTATUS[0]}"
  rm -rf "$tam"
  dong ""
  [ "$ma" = "0" ] || chet "Cài TISA BOT chưa xong. Chạy lại đúng lệnh này để làm tiếp, phần đã cài sẽ được bỏ qua. Nhật ký: $GHI"
}

bieu_tuong() {   # bieu tuong TISA BOT trong Applications, hong thi thoi
  local dich="/Applications" tam mnt
  [ "${TISA_KHONG_BIEU_TUONG:-0}" = "1" ] && return 0
  [ -d "/Applications/TISA BOT.app" ] || [ -d "$HOME/Applications/TISA BOT.app" ] && return 0
  [ -w "$dich" ] || { dich="$HOME/Applications"; mkdir -p "$dich"; }
  tam="$(mktemp -d)"
  if curl -fsL -m 300 -o "$tam/t.dmg" "https://github.com/tieusangstudio-hash/tisa-bot/releases/download/desktop/TISA-BOT-macOS.dmg"; then
    mnt="$(hdiutil attach -nobrowse -readonly "$tam/t.dmg" 2>/dev/null | awk -F'\t' '/\/Volumes\//{print $NF}')"
    if [ -d "$mnt/TISA BOT.app" ]; then
      cp -R "$mnt/TISA BOT.app" "$dich/" 2>/dev/null && xattr -dr com.apple.quarantine "$dich/TISA BOT.app" 2>/dev/null
    fi
    [ -n "$mnt" ] && hdiutil detach -quiet "$mnt" 2>/dev/null
  fi
  rm -rf "$tam"
}

chinh "$@"
