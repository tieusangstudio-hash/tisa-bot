#!/usr/bin/env bash
# ============================================================
# TISA BOT - build dist/TISAOS-macOS.zip: the TISA BOT.app of build-dmg.sh, zipped with its
# Unix permissions. Runs on Linux as well as on a Mac (no hdiutil), so a release needs no Mac.
# macOS opens the .zip by itself, and get-tisa.sh unpacks it with ditto.
#
#   bash packaging/macos/build-zip.sh
#   python tools/image/publish_download.py dist/TISAOS-macOS.zip desktop/TISAOS-macOS.zip
# ============================================================
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
DIST="${ROOT}/dist"
NO_DMG=1 bash "${ROOT}/packaging/macos/build-dmg.sh"
cd "${DIST}/dmg-stage"
# Fixed dates: the same app gives the same .zip, so a rebuild changes nothing for nobody.
find "TISA BOT.app" -exec touch -h -t 200001010000 {} +
rm -f "${DIST}/TISAOS-macOS.zip"
zip -q -r -X -y "${DIST}/TISAOS-macOS.zip" "TISA BOT.app"
cd "${DIST}"
rm -rf "${DIST}/dmg-stage"
echo "Built ${DIST}/TISAOS-macOS.zip"
