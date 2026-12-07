@echo off
title IronPulse Gym Pro - Build Windows Installer (.exe)
cd /d "%~dp0.."
echo ========================================================
echo   Building Windows Setup Installer (.exe) & Portable App
echo ========================================================
call npm run build:win
echo.
echo Done! Check the "release" folder for your sellable .exe installer.
pause
