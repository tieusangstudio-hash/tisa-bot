# ============================================================
# TISA BOT - them mot may Windows vao Nhieu may bang MOT lenh (V5.11)
#
#   powershell -NoProfile -ExecutionPolicy Bypass -Command "& ([scriptblock]::Create((irm <kho>/packaging/windows/them-may.ps1))) '<loi moi>'"
#
# Lenh nay lay o may chinh: He thong -> Nhieu may -> Them may. Loi moi dung mot lan, het han sau 15 phut:
#   https://dia-chi-tram#MA_GHEP.KHOA_CUA_LAN_GHEP
# Lam lan luot, khong hoi gi them:
#   1. dung ma ghep NGAY (cai dat co the lau hon 15 phut), cat ket qua vao %USERPROFILE%\.tisa\them-may;
#   2. cai TISA BOT bang TISA-BOT-Setup.exe che do im lang, co roi thi cap nhat len ban moi nhat;
#   3. dat tep cho-ghep.json cho TISA BOT tu tai va nhan cai dat, khoa API, ket noi; bo nao ve tiep o che do nen;
#   4. mo TISA BOT, vao thang.
# Dut giua chung thi chay lai DUNG lenh cu la lam tiep.
# ASCII only: Windows PowerShell 5.1 co the doc tep nay theo bang ma ANSI. Chu co dau gui cho may chinh nam trong base64.
# ============================================================
param([string]$Moi = "")

$ErrorActionPreference = "Stop"
$ProgressPreference = "SilentlyContinue"
[Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12

$Port = if ($env:TISA_PORT) { $env:TISA_PORT } else { "7777" }
$Dir = if ($env:TISA_HOME) { $env:TISA_HOME } else { Join-Path $env:USERPROFILE "TISABot" }
$May = "http://127.0.0.1:$Port"
$SetupUrl = if ($env:TISA_SETUP_URL) { $env:TISA_SETUP_URL } else { "https://github.com/tieusangstudio-hash/tisa-bot/releases/download/desktop/TISA-BOT-Setup.exe" }

function Buoc($n, $t) { Write-Host "  [$n/3] $t" -ForegroundColor Cyan }
function Xong($t) { Write-Host "        Xong  $t" -ForegroundColor Green }
function Dung($t) { Write-Host "" ; Write-Host "  [!] $t" -ForegroundColor Red ; Write-Host "" ; throw "TISA-DUNG" }
function Chu($b) { [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($b)) }
function KhongDau($t) {
  # Cua so lenh cu hien chu co dau thanh o vuong: bo dau truoc khi in.
  $d = [string]$t -creplace [string][char]0x0111, "d" -creplace [string][char]0x0110, "D"
  $d = $d.Normalize([Text.NormalizationForm]::FormD)
  return -join ($d.ToCharArray() | Where-Object { [Globalization.CharUnicodeInfo]::GetUnicodeCategory($_) -ne [Globalization.UnicodeCategory]::NonSpacingMark })
}
function Khoe { try { return (Invoke-WebRequest -Uri "$May/health" -UseBasicParsing -TimeoutSec 3).StatusCode -eq 200 } catch { return $false } }

# Doc tien do cua TISA BOT tren may nay. Invoke-RestMethod cua PowerShell 5.1 doc chu co dau sai bang ma, WebClient thi dung UTF-8.
function XemTienDo {
  $w = New-Object Net.WebClient
  $w.Encoding = [Text.Encoding]::UTF8
  $w.Proxy = $null
  try { return ConvertFrom-Json $w.DownloadString("$May/tisa-nhieu-may/nhan/tu-ghep") } finally { $w.Dispose() }
}

# Goi Tram. Tram tra loi 4xx kem JSON {loi}: doc ra de noi cho dung, khong nem loi tho cua PowerShell.
function Goi($Duong, $Than, $Quyen) {
  $h = @{ "User-Agent" = "tisa-bot" }
  if ($Quyen) { $h["Authorization"] = "Bearer $Quyen" }
  $b = [Text.Encoding]::UTF8.GetBytes((ConvertTo-Json $Than -Compress))
  for ($i = 0; $i -lt 3; $i++) {
    try {
      return Invoke-RestMethod -Method Post -Uri "$Tram/_tram/api$Duong" -Headers $h -Body $b -ContentType "application/json; charset=utf-8" -TimeoutSec 30
    } catch {
      $chu = ""
      if ($_.ErrorDetails -and $_.ErrorDetails.Message) { $chu = $_.ErrorDetails.Message }
      elseif ($_.Exception.Response -and $_.Exception.Response.GetResponseStream) {
        try { $chu = (New-Object IO.StreamReader($_.Exception.Response.GetResponseStream(), [Text.Encoding]::UTF8)).ReadToEnd() } catch { }
      }
      if ($chu) { try { return ConvertFrom-Json $chu } catch { } }
      Start-Sleep -Seconds 3
    }
  }
  return $null
}

function Nhip($Ban) {     # may chinh thay tien do cua may nay
  try { Goi "/nhip" @{ dia_chi = ""; ban = $Ban; he = "windows"; ten = $Ghep.ten } "$($Ghep.may_id).$($Ghep.khoa)" | Out-Null } catch { }
}

function MayChuChay {
  for ($i = 0; $i -lt 90; $i++) {
    if (Khoe) { return $true }
    if ($i -eq 15) {
      $vbs = Join-Path $Dir "start-tisa.vbs"
      if (Test-Path $vbs) { Start-Process wscript.exe -ArgumentList "//nologo `"$vbs`"" -WorkingDirectory $Dir }
    }
    Start-Sleep -Seconds 2
  }
  return $false
}

function CaiMoi {
  $out = Join-Path $env:TEMP "TISA-BOT-Setup.exe"
  Write-Host "        Dang tai bo cai..."
  try { Invoke-WebRequest -Uri $SetupUrl -OutFile $out -UseBasicParsing } catch { Dung "Khong tai duoc bo cai. Kiem tra mang roi chay lai lenh." }
  Write-Host "        Dang cai. Windows hoi quyen thi bam Yes." -ForegroundColor Yellow
  $p = Start-Process -FilePath $out -ArgumentList "/VERYSILENT /SUPPRESSMSGBOXES /NORESTART /SP-" -PassThru
  $null = $p.Handle
  $n = 0
  while (-not $p.WaitForExit(15000)) {
    $n++
    Nhip ((Chu "xJBhbmcgY8OgaSBUSVNBIEJPVA==") + " " + [Math]::Min(95, 5 + $n * 2) + "%")
    if ($n % 4 -eq 0) { Write-Host "        Van dang cai, da $([int]($n / 4)) phut..." }
  }
  if ($p.ExitCode -ne 0) { Dung "Cai TISA BOT chua xong (ma $($p.ExitCode)). Chay lai dung lenh nay de lam tiep, phan da cai se duoc bo qua." }
  $vbs = Join-Path $Dir "start-tisa.vbs"
  if (Test-Path $vbs) { Start-Process wscript.exe -ArgumentList "//nologo `"$vbs`"" -WorkingDirectory $Dir }
}

function CapNhat {
  $git = Get-Command git -ErrorAction SilentlyContinue
  if (-not $git) { return }
  $ErrorActionPreference = "Continue"      # git ghi loi binh thuong ra stderr, PowerShell 5.1 coi do la hong
  $cu = [string](& git -C $Dir rev-parse HEAD 2>$null)
  $moi = ([string](& git ls-remote "https://github.com/tieusangstudio-hash/tisa-bot.git" refs/heads/main 2>$null) -split "\s")[0]
  if ($moi -and $cu -and ($cu -ne $moi)) {
    & git -C $Dir merge-base --is-ancestor $moi HEAD 2>$null
    if ($LASTEXITCODE -ne 0) {
      Nhip (Chu "xJBhbmcgY+G6rXAgbmjhuq10IFRJU0EgQk9U")
      $ver = ""
      try { $ver = (Get-Content (Join-Path $Dir "VERSION") -TotalCount 1).Trim() } catch { }
      $p = Start-Process -FilePath (Join-Path $Dir ".venv\Scripts\python.exe") -WorkingDirectory $Dir -PassThru -WindowStyle Hidden `
        -ArgumentList "server\updater.py --old-sha $cu --old-version $ver --port $Port"
      $null = $p.Handle
      if (-not $p.WaitForExit(900000)) { Write-Host "        Cap nhat qua lau, dung ban dang co." -ForegroundColor Yellow }
    }
  }
}

function LamTuDau {
  $Moi = $Moi -replace "\s", ""
  $x = [regex]::Match($Moi, "^(https?://[A-Za-z0-9.:-]+)/?#([A-Za-z0-9-]{8,9})\.([A-Z0-9]{26})$")
  if (-not $x.Success) { Dung "Lenh bi thieu. Quay lai may chinh, bam Chep roi dan lai nguyen dong." }
  $script:Tram = $x.Groups[1].Value
  $ma = ($x.Groups[2].Value -replace "-", "").ToUpper()
  $khoaMoi = $x.Groups[3].Value

  Write-Host ""
  Write-Host "  Them may nay vao TISA BOT" -ForegroundColor Cyan
  Write-Host "  Khong can lam gi them, cu de cua so nay mo."
  Write-Host ""

  $tt = Join-Path $Dir "server"
  if ($env:TISA_STATE_DIR -and (Test-Path $env:TISA_STATE_DIR)) { $tt = $env:TISA_STATE_DIR }
  $ch = Join-Path $tt "nhieu-may\cau-hinh.json"
  if ((Test-Path $ch) -and ((Get-Content $ch -Raw) -match '"bat":\s*true')) {
    Dung "May nay da o trong Nhieu may roi. Muon chuyen nhom thi mo TISA BOT, He thong, Nhieu may, bam Tach may nay ra."
  }
  $so = Join-Path $env:USERPROFILE ".tisa\them-may"
  New-Item -ItemType Directory -Force -Path $so | Out-Null
  $soGhep = Join-Path $so "ghep-$ma.json"

  # ---- 1. dung ma ghep
  Buoc 1 "Noi voi may chinh"
  if (Test-Path $soGhep) {
    $script:Ghep = Get-Content $soGhep -Raw | ConvertFrom-Json
  } else {
    $tra = Goi "/ghep" @{ ma = $ma; ten = [string]$env:COMPUTERNAME; he = "windows"; ban = (Chu "xJBhbmcgY2h14bqpbiBi4buL") } ""
    if (-not $tra) { Dung "Khong noi duoc voi may chinh. Kiem tra mang roi chay lai lenh." }
    if (-not $tra.may_id -or -not $tra.goi) { Dung "Lenh nay da dung roi hoac da het han 15 phut. O may chinh bam Them may lay lenh moi." }
    $script:Ghep = [pscustomobject]@{ tram = $Tram; may_id = $tra.may_id; khoa = $tra.khoa; goi = $tra.goi; khoa_moi = $khoaMoi; ten = [string]$env:COMPUTERNAME
      the = ([Guid]::NewGuid().ToString("N") + [Guid]::NewGuid().ToString("N")) }
    [IO.File]::WriteAllText($soGhep, (ConvertTo-Json $Ghep -Compress))
    & icacls.exe $soGhep /inheritance:r /grant:r "$($env:USERNAME):F" 2>&1 | Out-Null
  }
  Xong "Da noi"

  # ---- 2. cai hoac cap nhat TISA BOT
  if ((Test-Path (Join-Path $Dir ".git")) -and (Test-Path (Join-Path $Dir ".venv\Scripts\python.exe"))) {
    Buoc 2 "Cap nhat TISA BOT tren may nay"
    CapNhat
  } else {
    Buoc 2 "Cai TISA BOT (khoang 5 den 15 phut)"
    CaiMoi
  }
  if (-not (MayChuChay)) { Dung "TISA BOT chua chay len duoc. Chay lai dung lenh nay de lam tiep." }
  Xong "TISA BOT dang chay"

  # ---- 3. nhan cai dat
  Buoc 3 "Nhan cai dat, khoa API, ket noi tu may chinh"
  if (-not (Test-Path (Join-Path $Dir "server\tisa_them_may.py"))) {
    Dung "Ban TISA BOT tren may nay chua ho tro lenh them may. Mo TISA BOT, bam Cap nhat roi chay lai dung lenh nay."
  }
  $nm = Join-Path $tt "nhieu-may"
  New-Item -ItemType Directory -Force -Path $nm | Out-Null
  [IO.File]::WriteAllText((Join-Path $nm "cho-ghep.json"), (ConvertTo-Json $Ghep -Compress))      # UTF-8 khong BOM
  try { Invoke-RestMethod -Method Post -Uri "$May/tisa-nhieu-may/nhan/tu-ghep" -TimeoutSec 20 | Out-Null } catch { }
  $im = 0 ; $cu = ""
  while ($true) {
    $t = $null
    try { $t = XemTienDo } catch { }
    if (-not $t) {
      $im++
      if ($im -eq 1) { Write-Host "        Dang khoi dong lai TISA BOT..." }
      if ($im -gt 200) { Dung "TISA BOT chua len lai. Chay lai dung lenh nay de lam tiep." }
    } elseif ($t.gd -eq "xong") { break }
    elseif ($t.gd -eq "loi") { Dung ((KhongDau $t.loi) + " Chay lai dung lenh nay de lam tiep.") }
    elseif ($t.gd -eq "khong_co") { $im++ ; if ($im -gt 40) { Dung "Chua nhan duoc cai dat. Chay lai dung lenh nay de lam tiep." } }
    else {
      $im = 0
      $d = (KhongDau $t.chu) + " " + [string]([Math]::Floor([int]$t.phan_tram / 10) * 10) + "%"
      if ($d -ne $cu) { Write-Host "        $d" ; $cu = $d }
    }
    Start-Sleep -Seconds 3
  }
  Xong "Da nhan du cai dat"
  Remove-Item $soGhep -Force -ErrorAction SilentlyContinue

  # ---- 4. mo
  Start-Process "$May/tisa-nhieu-may/nhan/vao?the=$($Ghep.the)"
  Write-Host ""
  Write-Host "  XONG. TISA BOT vua mo trong trinh duyet." -ForegroundColor Green
  Write-Host "  Bo nao dang ve tiep o che do nen: cong su, ky nang, tri nho ve truoc, ket qua cu ve sau."
  Write-Host "  Chi con mot viec lam tay: dang nhap Claude, ChatGPT mot lan tren may nay."
  Write-Host "  Dong cua so nay duoc roi."
  Write-Host ""
}

try { LamTuDau } catch {
  if ($_.Exception.Message -ne "TISA-DUNG") { Write-Host "  [!] $($_.Exception.Message)" -ForegroundColor Red ; Write-Host "  Chay lai dung lenh nay de lam tiep." }
}
