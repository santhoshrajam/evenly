@echo off
rem Creates a temporary public link to the Evenly app running on this PC.
rem Keep this window and both Evenly windows open while friends use the link.
echo Creating your share link... look for the https://....trycloudflare.com line below.
npx --yes cloudflared tunnel --url http://localhost:5173
pause
