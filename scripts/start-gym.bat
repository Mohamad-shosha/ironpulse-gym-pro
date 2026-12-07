@echo off
title IronPulse Gym Pro - Commercial Desktop
set ELECTRON_RUN_AS_NODE=
cd /d "%~dp0.."
echo ====================================================
echo   Starting IronPulse Gym Pro (Commercial Desktop)
echo ====================================================
if not exist "dist\index.html" (
  echo Building UI bundle for first run...
  call npm run build
)
echo Launching Desktop Application...
node scripts\launch-electron.cjs
if errorlevel 1 pause
