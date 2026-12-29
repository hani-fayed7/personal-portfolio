#!/bin/bash
# Runs once, when the database volume is first created.
# Creates the separate test database and gives the site's user access to it.
# The site's user gets access to these two databases only.
set -euo pipefail
mariadb -uroot -p"$MARIADB_ROOT_PASSWORD" <<SQL
CREATE DATABASE IF NOT EXISTS \`portfolio_test\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
GRANT ALL PRIVILEGES ON \`portfolio_test\`.* TO '${MARIADB_USER}'@'%';
FLUSH PRIVILEGES;
SQL
