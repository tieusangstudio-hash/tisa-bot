' ============================================
'  TISA BOT - chạy NGẦM (ẩn cửa sổ cmd)
'  Double-click file này (hoặc start-tisa.bat) để bật server ở chế độ nền.
'  Log ghi vào server\tisa.log. Dừng bằng stop-tisa.bat.
' ============================================
Set fso = CreateObject("Scripting.FileSystemObject")
root = fso.GetParentFolderName(WScript.ScriptFullName)
Set sh = CreateObject("WScript.Shell")

' QUAN TRỌNG: mọi lệnh đều cd /d vào root trước - KHÔNG dựa vào working directory
' kế thừa (CurrentDirectory không đáng tin tuỳ nơi gọi, từng làm bước stop chết
' im lặng với lỗi 'stop-tisa.bat is not recognized').

' Tắt instance cũ trước (ẩn, chờ xong). Output ghi server\stop-last.log để soi khi trục trặc.
' GỌI BẰNG ĐƯỜNG DẪN TUYỆT ĐỐI: tên trần "stop-tisa.bat" bị cmd từ chối tìm theo thư mục
' hiện tại khi môi trường có NoDefaultCurrentDirectoryInExePath (đường dẫn có "\" thì không sao).
sh.Run "cmd /c cd /d """ & root & """ && call """ & root & "\stop-tisa.bat"" > server\stop-last.log 2>&1", 0, True

' stop-tisa.bat just left server\stopped-on-purpose for the watchdog (tisa-watchdog.ps1).
' This is a START, so take it away again or the watchdog would stay silent forever.
marker = root & "\server\stopped-on-purpose"
If fso.FileExists(marker) Then fso.DeleteFile marker, True

' Keep the last 5 logs (tisa-1.log is the newest): the redirect below overwrites tisa.log.
On Error Resume Next
logBase = root & "\server\tisa"
If fso.FileExists(logBase & ".log") Then
  If fso.FileExists(logBase & "-5.log") Then fso.DeleteFile logBase & "-5.log", True
  For n = 4 To 1 Step -1
    If fso.FileExists(logBase & "-" & n & ".log") Then fso.MoveFile logBase & "-" & n & ".log", logBase & "-" & (n + 1) & ".log"
  Next
  fso.MoveFile logBase & ".log", logBase & "-1.log"
End If
Err.Clear
On Error GoTo 0

' Chạy server ẩn (0 = cửa sổ ẩn, False = không chờ). Output -> server\tisa.log
sh.Run "cmd /c cd /d """ & root & """ && .venv\Scripts\python.exe server\main.py > server\tisa.log 2>&1", 0, False

' 0.306.0: /open = cho server len roi MO dashboard (luc dang nhap may, luc cai xong). Chu repo 24/10/2026:
' "cai tisa tren win hoac mac thi cai khoi dong cung trinh duyet". Khong co /open (nut Cap nhat, start-tisa.bat)
' thi van chay ngam nhu cu, khong bat cua so nao. Mo dang cua so app giong TISA BOT.bat; chu trong file nay chi
' dung ASCII vi wscript doc file theo ANSI codepage.
If WScript.Arguments.Count > 0 Then
  If LCase(WScript.Arguments(0)) = "/open" Then MoDashboard
End If

Sub MoDashboard()
  Dim port, url, i, http, ok, cands, c, mo
  port = sh.ExpandEnvironmentStrings("%TISA_PORT%")
  If port = "%TISA_PORT%" Or port = "" Then port = "7777"
  url = "http://127.0.0.1:" & port
  ok = False
  For i = 1 To 60
    WScript.Sleep 1000
    On Error Resume Next
    Set http = CreateObject("MSXML2.ServerXMLHTTP.6.0")
    http.setTimeouts 2000, 2000, 2000, 2000
    http.Open "GET", url & "/health", False
    http.Send
    If Err.Number = 0 Then
      If http.Status = 200 Then ok = True
    End If
    Err.Clear
    On Error GoTo 0
    If ok Then Exit For
  Next
  cands = Array(sh.ExpandEnvironmentStrings("%ProgramFiles(x86)%") & "\Microsoft\Edge\Application\msedge.exe", _
                sh.ExpandEnvironmentStrings("%ProgramFiles%") & "\Microsoft\Edge\Application\msedge.exe", _
                sh.ExpandEnvironmentStrings("%ProgramFiles%") & "\Google\Chrome\Application\chrome.exe", _
                sh.ExpandEnvironmentStrings("%LocalAppData%") & "\Google\Chrome\Application\chrome.exe")
  mo = CachMo(url)
  If mo = "web" Then
    sh.Run url, 1, False
    Exit Sub
  End If
  If mo = "chrome" Then cands = Array(cands(2), cands(3))
  For Each c In cands
    If fso.FileExists(c) Then
      sh.Run """" & c & """ --app=" & url, 1, False
      Exit Sub
    End If
  Next
  sh.Run url, 1, False
End Sub

' V5.08: which browser to open. "web" = the default browser (machine just installed: the student is signed in to
' tisaagent.com there and connects with one click). "chrome" / "edge" = the browser this machine was connected from,
' where the TISA BOT login lives. "" = no answer or an older machine: same order as always. ASCII only.
Function CachMo(goc)
  Dim http, t, m
  CachMo = ""
  t = ""
  On Error Resume Next
  Set http = CreateObject("MSXML2.ServerXMLHTTP.6.0")
  http.setTimeouts 2000, 2000, 5000, 5000
  http.Open "GET", goc & "/auth/status", False
  http.Send
  If Err.Number = 0 Then t = http.responseText
  Err.Clear
  On Error GoTo 0
  For Each m In Array("web", "chrome", "edge")
    If InStr(t, """tisa_mo"":""" & m & """") > 0 Then CachMo = m
  Next
End Function
