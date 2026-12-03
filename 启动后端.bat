@echo off
chcp 65001 >nul
cd /d "%~dp0server"

if not exist ".env" (
  copy ".env.example" ".env" >nul
  echo 已生成 server\.env，请先用记事本打开并修改 DB_PASSWORD 等配置，然后重新运行本脚本。
  pause
  exit /b
)

if not exist "node_modules" (
  echo 正在安装后端依赖，请稍候...
  npm install
)

echo 正在启动后端服务，默认端口 3000...
node app.js
pause
