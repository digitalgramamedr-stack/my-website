@echo off
chcp 65001 >nul
echo ========================================================
echo   Digital Gramam CSC - Safe GitHub Update & Vercel Deploy
echo ========================================================
cd /d "%~dp0"

git add -A
git commit -m "Update Digital Gramam CSC Next.js platform"
git push -u origin main

echo.
echo ========================================================
echo   Done! Vercel will auto-deploy your update in ~1 minute.
echo ========================================================
pause
