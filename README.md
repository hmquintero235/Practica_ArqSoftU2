# Práctica: Microservicios con contenedores

| Componente | Tecnología | Base de datos | Puerto |
|---|---|---|---|
| frontend | React + Vite (nginx) | — | 8080 (publicado) |
| api-gateway | Spring Cloud Gateway | — | 3000 (publicado) |
| servicio-auth | Bun + Fastify + JWT | — | 3004 (interno) |
| servicio-cliente | Bun + Fastify + Sequelize | PostgreSQL | 3001 (interno) |
| servicio-producto | Python + FastAPI + SQLAlchemy | SQLite | 3002 (interno) |
| servicio-factura | NestJS + Prisma 8 | MongoDB | 3003 (interno) |

## Ejecutar todo con Docker
```
docker compose up -d --build
docker compose ps
```
- Aplicación web: http://localhost:8080
- API Gateway: http://localhost:3000

Usuarios (definidos en `.env`):
- `admin` / `Admin123*` (ADMINISTRADOR)
- `usuario` / `Usuario123*` (USUARIO)

> Si ya tenías volúmenes de una versión anterior, recréalos **una sola vez** para que se creen los usuarios con privilegios restringidos: `docker compose down -v` y luego `docker compose up -d --build`.

## Desarrollo local (sin Docker para los servicios)
```
docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d postgres mongodb
cd servicio-auth     && bun run index.ts
cd servicio-cliente  && bun run index.ts
cd servicio-producto && uvicorn main:app --host 0.0.0.0 --port 3002 --reload
cd servicio-factura  && npm run start:dev
cd api-gateway       && .\mvnw.cmd spring-boot:run
cd frontend          && npm install && npm run dev      (http://localhost:5173)
```

## Seguridad
Ver [SEGURIDAD.md](SEGURIDAD.md): las 9 medidas implementadas y las pruebas.
