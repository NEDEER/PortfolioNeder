@echo off
title Neder 3D Portfolio Server
cd /d "%~dp0"
set "PATH=C:\Program Files\nodejs;%PATH%"
echo Starting Neder 3D Robotics & Electronics Portfolio on http://localhost:8080/ ...
node node_modules/vite/bin/vite.js --port 8080 --open
pause
