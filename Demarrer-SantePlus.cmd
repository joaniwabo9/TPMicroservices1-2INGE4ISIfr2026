@echo off
chcp 65001 >nul
title SantePlus - demarrage
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0demarrer.ps1"
echo.
echo Appuyez sur une touche pour fermer cette fenetre.
pause >nul
