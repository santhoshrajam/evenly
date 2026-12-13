@echo off
rem Starts the Evenly backend and frontend in two windows that stay open.
rem Installs packages first if they are missing.
start "Evenly BACKEND" cmd /k "cd /d "%~dp0" && (if not exist node_modules npm install) && npm run dev"
start "Evenly FRONTEND" cmd /k "cd /d "%~dp0..\frontend" && (if not exist node_modules\.bin\vite.cmd npm install) && npm run dev"
