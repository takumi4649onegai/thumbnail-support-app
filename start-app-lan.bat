@echo off
cd /d "%~dp0"
echo サムネ案件サポートアプリをLAN向けに起動します。
echo 同じWi-Fi内の端末から、このPCのIPアドレスとポート5173でアクセスできます。
echo 例: http://192.168.x.x:5173/
echo.
echo PCのIPアドレス確認用:
ipconfig | findstr /i "IPv4"
echo.
start "" "http://localhost:5173/"
npm.cmd run dev -- --host 0.0.0.0 --port 5173
pause
