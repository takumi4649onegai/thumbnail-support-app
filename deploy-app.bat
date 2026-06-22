@echo off
setlocal enabledelayedexpansion
cd /d "%~dp0"

echo.
echo サムネ案件サポートアプリをビルドしてGitHubへ更新します。
echo Vercel連携済みの場合、push後に公開URLも自動更新されます。
echo.

git rev-parse --is-inside-work-tree >nul 2>nul
if errorlevel 1 (
  echo このフォルダはまだGit管理されていません。
  echo 先にGitHubリポジトリ作成、git init、remote設定、初回pushを行ってください。
  echo 手順は DEPLOY.md を確認してください。
  pause
  exit /b 1
)

echo [1/6] build確認中...
npm.cmd run build
if errorlevel 1 (
  echo.
  echo buildに失敗しました。GitHubへpushせずに停止します。
  pause
  exit /b 1
)

echo.
echo [2/6] Git状態:
git status

echo.
git remote get-url origin >nul 2>nul
if errorlevel 1 (
  echo GitHubリモート origin が未設定です。
  echo 例: git remote add origin https://github.com/USER/REPO.git
  echo remote設定後にもう一度 deploy-app.bat を実行してください。
  pause
  exit /b 1
)

set "DEFAULT_MESSAGE=update thumbnail support app %DATE% %TIME%"
set /p COMMIT_MESSAGE=コミットメッセージを入力してください（未入力なら日時つき更新メッセージ）: 
if "%COMMIT_MESSAGE%"=="" set "COMMIT_MESSAGE=%DEFAULT_MESSAGE%"

echo.
echo [3/6] 変更を追加中...
git add .
if errorlevel 1 (
  echo git add に失敗しました。
  pause
  exit /b 1
)

echo.
echo [4/6] コミット作成中...
git commit -m "%COMMIT_MESSAGE%"
if errorlevel 1 (
  echo.
  echo コミットする変更がない、またはcommitに失敗しました。
  echo 変更がない場合はこのまま終了して問題ありません。
  pause
  exit /b 0
)

echo.
echo [5/6] GitHubへpush中...
git push
if errorlevel 1 (
  echo.
  echo pushに失敗しました。remote設定、ブランチ、ログイン状態を確認してください。
  pause
  exit /b 1
)

echo.
echo [6/6] 完了しました。
echo Vercel連携済みの場合、数分後に公開URLへ反映されます。
pause
