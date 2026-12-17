@echo off
title One Night
cd /d "%~dp0"
node open.mjs
if errorlevel 1 pause
