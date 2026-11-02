@echo off
setlocal
cd /d "%~dp0"
echo Preparation de SwipePhoto pour Android...
call npm install
if errorlevel 1 goto :error
call npm run android:prepare
if errorlevel 1 goto :error
call npm run android:open
if errorlevel 1 goto :error
echo Android Studio est ouvert. Attendez la synchronisation puis generez un APK.
pause
exit /b 0
:error
echo Preparation interrompue. Lisez le message ci-dessus avant de reessayer.
pause
exit /b 1