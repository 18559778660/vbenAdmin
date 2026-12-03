@echo off
cd /d "%~dp0"
pnpm --filter @vben/web-antd build
if errorlevel 1 (
  echo 编译失败
  exit /b 1
)
echo 编译成功: apps\web-antd\dist.zip
