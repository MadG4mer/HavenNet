@echo off
echo ===================================================
echo   STARTING NEIGHBORNET (Production Mode)
echo   - SDK: 54.0.0 (Stable)
echo   - Node: v24 (Patched)
echo   - Port: 8081 (Cleared)
echo ===================================================

:: Kill any stray node processes to free ports
taskkill /F /IM node.exe >nul 2>&1

:: Set environment variable for Node 24 compatibility
set NODE_OPTIONS=--no-experimental-strip-types

:: Clear cache and start server
echo Starting Metro Bundler...
npx expo start --clear --go --offline

pause
