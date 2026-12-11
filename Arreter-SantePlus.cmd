@echo off
chcp 65001 >nul
title SantePlus - arret
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0demarrer.ps1" -Arreter
echo.
echo Appuyez sur une touche pour fermer cette fenetre.
pause >nul
