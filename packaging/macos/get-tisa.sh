#!/bin/bash
# ============================================================
# TISA BOT - one-line install for macOS, no "cannot be opened" block
#
#   curl -fsSL https://git.tisaos.com/tisa-os/raw/packaging/macos/get-tisa.sh | bash
#
# Downloads the same TISAOS-macOS.zip the website links to, copies TISA BOT.app into
# Applications, then runs its first-time install right here in this Terminal window.
# A .zip since 0.686.2: it is built on any machine (packaging/macos/build-zip.sh), where a .dmg
# needed a Mac.
# Why no Gatekeeper prompt: macOS only checks files a browser saved (they carry a quarantine
# flag), and the app is not signed with an Apple Developer ID yet. A file curl downloads
# carries no such flag.
# ============================================================
set -euo pipefail

URL="https://git.tisaos.com/dl/desktop/TISAOS-macOS.zip"
[ "$(uname -s)" = "Darwin" ] || { echo "This installer is for macOS. On Linux run ./install.sh from the repo."; exit 1; }

TMP="$(mktemp -d)"
cleanup() { rm -rf "${TMP}"; }
trap cleanup EXIT

echo ""
echo "  TISA BOT: dang tai bo cai... (downloading)"
curl -fL --progress-bar -o "${TMP}/TISAOS-macOS.zip" "${URL}"
# ditto keeps each file's permissions, so the app's launcher stays executable.
ditto -x -k "${TMP}/TISAOS-macOS.zip" "${TMP}/app"
[ -d "${TMP}/app/TISA BOT.app" ] || { echo "The download has no TISA BOT.app"; exit 1; }

# /Applications when it is writable (an admin account), else ~/Applications.
DEST="/Applications"
[ -w "${DEST}" ] || { DEST="${HOME}/Applications"; mkdir -p "${DEST}"; }
# Replace only the app bundle; the brain lives in ~/TISAOS and is never touched here.
rm -rf "${DEST}/TISA BOT.app"
cp -R "${TMP}/app/TISA BOT.app" "${DEST}/"
xattr -dr com.apple.quarantine "${DEST}/TISA BOT.app" 2>/dev/null || true
echo "  Da chep TISA BOT vao ${DEST} (copied to ${DEST})"

APP="${DEST}/TISA BOT.app"
if [ -d "${HOME}/TISAOS/.git" ] && [ -x "${HOME}/TISAOS/.venv/bin/python" ]; then
  echo "  TISA BOT da cai san, dang mo... (already installed, opening)"
  open "${APP}"
  exit 0
fi
# First install in THIS window. stdin is the curl pipe, so give the installer the keyboard
# back: install.sh asks for the TISA BOT admin account and may ask for the Mac password.
bash "${APP}/Contents/Resources/bootstrap.sh" < /dev/tty
