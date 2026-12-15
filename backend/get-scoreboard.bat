@echo off
cd /d "%~dp0"
if not exist node_modules call npm install
echo Type the phone numbers of your own and test accounts, separated by commas, then press Enter.
set /p NUMS=Numbers: 
node scripts\scoreboard.js --exclude %NUMS%
pause
