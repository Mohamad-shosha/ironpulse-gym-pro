@echo off
title Create IronPulse Gym Pro Desktop Shortcut
powershell -NoProfile -ExecutionPolicy Bypass -Command "$s = (New-Object -ComObject WScript.Shell).CreateShortcut([Environment]::GetFolderPath('Desktop') + '\IronPulse Gym Pro.lnk'); $s.TargetPath = 'wscript.exe'; $s.Arguments = '\"d:\System-Gym\ironpulse-gym\scripts\launch-silent.vbs\"'; $s.WorkingDirectory = 'd:\System-Gym\ironpulse-gym'; $s.IconLocation = 'd:\System-Gym\ironpulse-gym\public\assets\gym-logo.ico,0'; $s.Description = 'IronPulse Gym Pro - نظام إدارة الجيم الاحترافي'; $s.Save()"
echo.
echo Desktop shortcut "IronPulse Gym Pro" created successfully with Gym Icon!
pause
