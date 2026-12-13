@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"

echo ========================================
echo   挂绿荔枝 · 3D 互动展示 一键启动
echo ========================================

where node >nul 2>nul
if errorlevel 1 goto :no_node
where npm >nul 2>nul
if errorlevel 1 goto :no_node

for /f "delims=" %%v in ('node -v') do set "NODE_VER=%%v"
for /f "delims=" %%v in ('call npm -v') do set "NPM_VER=%%v"
echo Node.js: %NODE_VER% ^| npm: %NPM_VER%

if not exist "node_modules" (
  echo 首次启动，正在安装项目依赖...
  if exist "package-lock.json" (
    call npm ci
    if errorlevel 1 call npm install
  ) else (
    call npm install
  )
  if errorlevel 1 (
    echo 依赖安装失败（可能处于离线环境）。
    if exist "dist\index.html" (
      echo 正在直接打开离线成品 dist\index.html ...
      start "" "dist\index.html"
      exit /b 0
    )
    pause
    exit /b 1
  )
)

echo 正在启动本地预览服务器并自动打开浏览器（按 Ctrl+C 停止）...
call npm run dev -- --open
if errorlevel 1 pause
exit /b 0

:no_node
echo 未检测到 Node.js / npm。
if exist "dist\index.html" (
  echo 正在直接打开离线成品 dist\index.html ...
  start "" "dist\index.html"
  exit /b 0
)
echo 请先安装 Node.js（建议 22.12 以上版本）：https://nodejs.org/
pause
exit /b 1
