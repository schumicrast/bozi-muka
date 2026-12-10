@echo off
rem Spusti mapu na http://localhost:8000 (potrebuje Python nebo Node.js)
cd /d "%~dp0"
start "" http://localhost:8000/
where py >nul 2>nul && (py -m http.server 8000 & goto :eof)
where python >nul 2>nul && (python -m http.server 8000 & goto :eof)
where npx >nul 2>nul && (npx --yes http-server -p 8000 & goto :eof)
echo Nenasel jsem Python ani Node.js. Nainstalujte Python z https://www.python.org/ a spustte znovu.
pause
