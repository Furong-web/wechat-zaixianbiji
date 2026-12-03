@echo off
echo ============================================
echo  笔记系统后端API服务器 (端口3005)
echo ============================================
echo.
echo 注意: 您需要先安装MySQL数据库
echo 请运行 install_mysql.bat 安装MySQL
echo 然后运行 setup_mysql.sql 配置数据库
echo.
echo 按任意键启动服务器...
pause > nul
echo.
echo 启动Note System Backend API...
node app.js