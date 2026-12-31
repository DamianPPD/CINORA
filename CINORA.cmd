@echo off
setlocal
cd /d "%~dp0"
if not exist "package.json" goto unpack
if not exist "desktop\main.cjs" goto unpack
set "CINORA_RUNTIME=%LOCALAPPDATA%\CINORA\runtime-45.8.3"
if exist "%CINORA_RUNTIME%\electron.exe" goto ready
echo CINORA 0.6.6 - pierwsze uruchomienie. Pobieranie Electron dla Windows x64...
echo First launch - downloading Electron for Windows x64...
powershell.exe -NoProfile -NonInteractive -Command "$ErrorActionPreference='Stop'; $ProgressPreference='SilentlyContinue'; $dest=$env:CINORA_RUNTIME; $tmp=Join-Path $env:TEMP ('cinora-'+[Guid]::NewGuid().ToString()+'.zip'); $stage=$dest+'.'+[Guid]::NewGuid().ToString(); try{[void][IO.Directory]::CreateDirectory((Split-Path -Parent $dest));Invoke-WebRequest -UseBasicParsing -Uri 'https://github.com/electron/electron/releases/download/v45.8.3/electron-v45.8.3-win32-x64.zip' -OutFile $tmp;if((Get-FileHash -LiteralPath $tmp -Algorithm SHA256).Hash -ne 'ecd177071a451c969516cc945187ea1c9dcd5c95804c852081e8d36a994c7600'){throw 'Niepoprawna suma kontrolna Electron'}; Expand-Archive -LiteralPath $tmp -DestinationPath $stage; if(Test-Path -LiteralPath $dest){throw 'Sprawdz folder runtime w LocalAppData\CINORA'}; Move-Item -LiteralPath $stage -Destination $dest}finally{if(Test-Path -LiteralPath $tmp){Remove-Item -LiteralPath $tmp}}"
if errorlevel 1 goto failed
:ready
start "" "%CINORA_RUNTIME%\electron.exe" .
exit /b
:unpack
echo Rozpakuj cale archiwum ZIP i uruchom CINORA.cmd z folderu.
echo Extract the entire ZIP and run CINORA.cmd from the extracted folder.
pause
exit /b 1
:failed
echo Startup failed. Check your connection and README.en.md.
echo Nie udalo sie przygotowac aplikacji. Sprawdz internet i START.txt.
pause
exit /b 1
