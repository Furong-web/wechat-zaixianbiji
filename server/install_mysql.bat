@echo off
echo ============================================
echo  MySQL安装和配置脚本
echo ============================================
echo.
echo 步骤1: 下载并安装MySQL
echo 请访问: https://dev.mysql.com/downloads/mysql/
echo 下载 MySQL Installer for Windows
echo.
echo 步骤2: 安装MySQL Community Server
echo 1. 运行安装程序
echo 2. 选择"Developer Default"
echo 3. 设置root密码 (例如: your_mysql_password)
echo 4. 完成安装
echo.
echo 步骤3: 启动MySQL服务
echo 按任意键启动MySQL服务...
pause > nul
net start mysql80

echo.
echo 步骤4: 测试MySQL连接
echo 按任意键测试连接...
pause > nul
mysql -u root -p -e "SELECT VERSION();" 2> nul
if %errorlevel% neq 0 (
    echo MySQL连接失败，请检查:
    echo 1. MySQL服务是否启动
    echo 2. 用户名和密码是否正确
    echo 3. MySQL是否在PATH中
) else (
    echo MySQL连接成功!
)

echo.
echo ============================================
echo 数据库配置完成!
echo ============================================
echo.
echo 重要: 请设置 backend/.env 文件中的数据库密码:
echo DB_PASSWORD=your_mysql_password
echo.
pause