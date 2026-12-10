# BỘ CÀI TISA ĐẠO DIỄN EDIT VIDEO — Windows 10/11
# Cách chạy: bấm chuột phải tệp này > "Run with PowerShell". Hoặc trong PowerShell:
#   powershell -ExecutionPolicy Bypass -File cai-dat-windows.ps1 [-Claude] [-TisaBot] [-Kiem]
#   -Claude   nối các skill vào %USERPROFILE%\.claude\skills (Claude Code / Claude Desktop)
#   -TisaBot  cài cộng sự "Video Chuyên Gia" vào TISA BOT (%USERPROFILE%\TISABot)
#   -Kiem     chỉ kiểm tra
# Cài vào %USERPROFILE%\.tisa-dao-dien: Python riêng (venv) + thư viện, Node.js bản gọn (nếu máy chưa có), thư viện Remotion.
param([switch]$Claude, [switch]$TisaBot, [switch]$Kiem)
$ErrorActionPreference = "Continue"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$SK = Split-Path -Parent (Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path))   # thư mục skills/
$NHA = Join-Path $env:USERPROFILE ".tisa-dao-dien"
New-Item -ItemType Directory -Force -Path $NHA | Out-Null
function Xanh($s) { Write-Host $s -ForegroundColor Green }
function Vang($s) { Write-Host $s -ForegroundColor Yellow }
function Loi($s) { Write-Host $s -ForegroundColor Red }

Write-Host "== 1/5 Python =="
$PY = $null
foreach ($c in @("py -3.12", "py -3.11", "py -3", "python")) {
  $p = $c.Split(" ")
  $pa = @($p | Select-Object -Skip 1)
  try { $v = & $p[0] @pa -c "import sys; print(sys.version_info >= (3, 9))" 2>$null } catch { $v = $null }
  if ($v -eq "True") { $PY = $p; break }
}
if (-not $PY -and -not $Kiem) {
  Vang "Máy chưa có Python 3.9+. Thử cài bằng winget…"
  winget install -e --id Python.Python.3.12 --accept-package-agreements --accept-source-agreements
  $PY = @("py", "-3.12")
}
if (-not $PY) { Loi "Chưa có Python. Tải tại https://www.python.org/downloads/windows/ (tick 'Add python.exe to PATH'), rồi chạy lại."; exit 1 }
$VPY = Join-Path $NHA "venv\Scripts\python.exe"
if (-not $Kiem) {
  $pa = @($PY | Select-Object -Skip 1)
  if (-not (Test-Path $VPY)) { & $PY[0] @pa -m venv (Join-Path $NHA "venv") }
  Write-Host "Cài thư viện (lần đầu 2-5 phút)…"
  & $VPY -m pip install -q --disable-pip-version-check -U pip
  & $VPY -m pip install -q --disable-pip-version-check pillow numpy imageio-ffmpeg onnxruntime opencv-python-headless faster-whisper soundfile
  if ($LASTEXITCODE -ne 0) { Vang "Có thư viện cài lỗi — chạy lại khi mạng ổn định." }
}
if (Test-Path $VPY) { Xanh "Python riêng: $VPY" }

Write-Host "== 2/5 ffmpeg =="
if (Get-Command ffmpeg -ErrorAction SilentlyContinue) { Xanh "ffmpeg: có sẵn" } else { Xanh "ffmpeg: dùng bản kèm thư viện imageio-ffmpeg" }

Write-Host "== 3/5 Node.js (vẽ motion graphic gốc) =="
$NODE = $null
$n = Get-Command node -ErrorAction SilentlyContinue
if ($n) { $maj = [int](& node -p "process.versions.node.split('.')[0]"); if ($maj -ge 18) { $NODE = $n.Source } }
if (-not $NODE -and (Test-Path (Join-Path $NHA "node\node.exe"))) { $NODE = Join-Path $NHA "node\node.exe" }
if (-not $NODE -and -not $Kiem) {
  try {
    $arch = if ($env:PROCESSOR_ARCHITECTURE -eq "ARM64") { "arm64" } else { "x64" }
    $sha = (Invoke-WebRequest -UseBasicParsing "https://nodejs.org/dist/latest-v22.x/SHASUMS256.txt").Content
    $ten = [regex]::Match($sha, "node-v22[0-9.]*-win-$arch\.zip").Value
    Write-Host "Tải $ten từ nodejs.org…"
    $zip = Join-Path $NHA "node.zip"
    Invoke-WebRequest -UseBasicParsing "https://nodejs.org/dist/latest-v22.x/$ten" -OutFile $zip
    $tam = Join-Path $NHA "node-tam"; Remove-Item -Recurse -Force $tam, (Join-Path $NHA "node") -ErrorAction SilentlyContinue
    Expand-Archive $zip -DestinationPath $tam; Move-Item (Get-ChildItem $tam)[0].FullName (Join-Path $NHA "node"); Remove-Item -Recurse -Force $tam, $zip
    $NODE = Join-Path $NHA "node\node.exe"
  } catch { Vang "Không tải được Node.js: vẫn dựng được, graphic dùng bản vẽ sẵn." }
}
if ($NODE) { Xanh "Node: $NODE" }

Write-Host "== 4/5 Thư viện Remotion =="
$MO = Join-Path $SK "tisa-dao-dien-edit\motion"
if ($NODE -and -not $Kiem -and -not (Test-Path (Join-Path $MO "node_modules\remotion"))) {
  $env:PATH = (Split-Path $NODE) + ";" + $env:PATH
  Push-Location $MO; & npm install --no-audit --no-fund --loglevel=error; Pop-Location
}
if (Test-Path (Join-Path $MO "node_modules\remotion")) { Xanh "Remotion: sẵn sàng" } else { Vang "Remotion: chưa cài" }

Write-Host "== 5/5 Kiểm tra =="
if (Test-Path $VPY) { & $VPY (Join-Path $SK "tisa-dao-dien-edit\scripts\moi_truong.py") }

if ($Claude -and -not $Kiem) {
  $dich = Join-Path $env:USERPROFILE ".claude\skills"; New-Item -ItemType Directory -Force -Path $dich | Out-Null
  Get-ChildItem $SK -Directory | ForEach-Object {
    $d = Join-Path $dich $_.Name
    if (Test-Path $d) { cmd /c rmdir "$d" 2>$null; Remove-Item -Recurse -Force $d -ErrorAction SilentlyContinue }
    cmd /c mklink /J "$d" "$($_.FullName)" | Out-Null
  }
  Xanh "Đã nối các skill vào $dich (giữ thư mục bộ cài này, đừng xoá)."
}
Write-Host ""
Xanh "XONG. Mở trợ lý AI và gõ: Bắt đầu"
