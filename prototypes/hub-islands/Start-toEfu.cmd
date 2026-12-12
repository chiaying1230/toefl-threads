@echo off
setlocal
cd /d "%~dp0"
echo Starting local toEfu + Firestore Emulator ...
echo Keep this window open. Press Ctrl+C to stop.
node preview.mjs --open
if errorlevel 1 pause

