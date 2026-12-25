@echo off
start "" "http://127.0.0.1:4173/"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0serve.ps1"
