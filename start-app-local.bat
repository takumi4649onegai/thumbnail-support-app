@echo off
cd /d "%~dp0"
echo サムネ案件サポートアプリをローカル起動します。
echo ブラウザで http://localhost:5173/ を開きます。
start "" "http://localhost:5173/"
npm.cmd run dev -- --host 127.0.0.1 --port 5173
pause
