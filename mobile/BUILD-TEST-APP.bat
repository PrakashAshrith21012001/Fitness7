@echo off
rem Builds the Fitness 7 test app and gives an install link (same way as Kovise Agromart).
rem Double-click this file. Sign in to Expo as firstgradeinfotech if it asks, and answer Y to its questions.
cd /d "%~dp0.."
call npm install
cd /d "%~dp0"
call npx --yes eas-cli@latest whoami || call npx --yes eas-cli@latest login
call npx --yes eas-cli@latest init
call npx --yes eas-cli@latest build --platform android --profile preview
echo.
echo The https://expo.dev/... link above is the install link for the client.
pause
