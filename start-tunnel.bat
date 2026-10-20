@echo off
title SR FINANCE - Live Backend Tunnel
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "./scripts/start-tunnel.ps1"
pause
