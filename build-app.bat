@echo off
echo building brain...
echo.

REM Check if pnpm is installed
where pnpm >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo Error: pnpm is not installed. Please install pnpm first.
    exit /b 1
)

REM Check if Rust is installed
where cargo >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo Error: Rust is not installed. Please install Rust from https://rustup.rs/
    exit /b 1
)

echo Step 1: Installing dependencies...
call pnpm install

echo.
echo Step 2: Building the app...
call pnpm build-app

echo.
echo ========================================
echo build completed!
echo.
echo The installer can be found at:
echo src-tauri\target\release\bundle\
echo.
echo - MSI installer: msi\brain_0.2.0_x64_en-US.msi
echo - EXE installer: nsis\brain_0.2.0_x64-setup.exe
echo.
echo ========================================
pause