@echo off
title Publish website changes
cd /d "%~dp0"
echo.
echo  === Publishing your changes to the live website ===
echo.
git add -A
set /p MSG="Short note about this change (Enter = 'website update'): "
if "%MSG%"=="" set MSG=website update
git commit -m "%MSG%"
git push origin main
if errorlevel 1 (
  echo.
  echo  Push failed - check your internet / GitHub login and run this again.
  pause
  exit /b 1
)
echo.
echo  Done. GitHub is now building and deploying (about 5-8 minutes).
echo  Watch progress: https://github.com/mail2startupkaro-lgtm/Nandram-Num/actions
echo.
pause
