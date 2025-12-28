-- 修改root用户的认证方式为mysql_native_password
ALTER USER 'root'@'localhost' IDENTIFIED WITH mysql_native_password BY '345345';
ALTER USER 'root'@'%' IDENTIFIED WITH mysql_native_password BY '345345';
ALTER USER 'root'@'::1' IDENTIFIED WITH mysql_native_password BY '345345';

-- 授予root用户从任何主机访问的权限（仅限本地开发环境）
GRANT ALL PRIVILEGES ON *.* TO 'root'@'%' WITH GRANT OPTION;

-- 授予root用户从IPv6地址(::1)访问的权限
GRANT ALL PRIVILEGES ON *.* TO 'root'@'::1' WITH GRANT OPTION;

-- 刷新权限
FLUSH PRIVILEGES;
