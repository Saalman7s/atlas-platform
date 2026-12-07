#!/bin/bash
set -e

psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<-EOSQL
  SELECT 'CREATE DATABASE etebar_db' WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'etebar_db')\gexec
  SELECT 'CREATE DATABASE payroll_db' WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'payroll_db')\gexec
  SELECT 'CREATE DATABASE aip_db'    WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'aip_db')\gexec
  SELECT 'CREATE DATABASE mizban_db' WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'mizban_db')\gexec
  SELECT 'CREATE DATABASE bonyad_roshd_db' WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'bonyad_roshd_db')\gexec
  SELECT 'CREATE DATABASE aatilis_db' WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'aatilis_db')\gexec
  SELECT 'CREATE DATABASE vakil_yar_db' WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'vakil_yar_db')\gexec
  SELECT 'CREATE DATABASE kalapix_db' WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'kalapix_db')\gexec
  SELECT 'CREATE DATABASE bazaar_db' WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'bazaar_db')\gexec
  SELECT 'CREATE DATABASE smart_org_db' WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'smart_org_db')\gexec
  SELECT 'CREATE DATABASE barname_db' WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'barname_db')\gexec
  GRANT ALL PRIVILEGES ON DATABASE etebar_db TO $POSTGRES_USER;
  GRANT ALL PRIVILEGES ON DATABASE payroll_db TO $POSTGRES_USER;
  GRANT ALL PRIVILEGES ON DATABASE aip_db TO $POSTGRES_USER;
  GRANT ALL PRIVILEGES ON DATABASE mizban_db TO $POSTGRES_USER;
  GRANT ALL PRIVILEGES ON DATABASE bonyad_roshd_db TO $POSTGRES_USER;
  GRANT ALL PRIVILEGES ON DATABASE aatilis_db TO $POSTGRES_USER;
  GRANT ALL PRIVILEGES ON DATABASE vakil_yar_db TO $POSTGRES_USER;
  GRANT ALL PRIVILEGES ON DATABASE kalapix_db TO $POSTGRES_USER;
  GRANT ALL PRIVILEGES ON DATABASE bazaar_db TO $POSTGRES_USER;
  GRANT ALL PRIVILEGES ON DATABASE smart_org_db TO $POSTGRES_USER;
  GRANT ALL PRIVILEGES ON DATABASE barname_db TO $POSTGRES_USER;
EOSQL

echo "✅ Databases etebar_db, payroll_db, aip_db, mizban_db, bonyad_roshd_db, aatilis_db, vakil_yar_db, kalapix_db, bazaar_db, smart_org_db, barname_db ready."
