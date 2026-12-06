#!/bin/sh
# Restricción de privilegios: servicio-cliente usa su propio usuario, sin permisos de superusuario.
# Solo puede conectarse a la base "cliente" y trabajar en su esquema.
set -e
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<-EOSQL
    CREATE USER ${CLIENTE_DB_USER} WITH PASSWORD '${CLIENTE_DB_PASSWORD}' NOSUPERUSER NOCREATEDB NOCREATEROLE;
    REVOKE ALL ON DATABASE ${POSTGRES_DB} FROM PUBLIC;
    GRANT CONNECT ON DATABASE ${POSTGRES_DB} TO ${CLIENTE_DB_USER};
    GRANT USAGE, CREATE ON SCHEMA public TO ${CLIENTE_DB_USER};
EOSQL
