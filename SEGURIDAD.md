# Medidas de seguridad implementadas (Paso 19)

Se implementaron **9 medidas**: las 2 obligatorias y 7 adicionales.

| N.º | Medida | Dónde se implementó |
|---|---|---|
| 1 | Autenticación con JWT (obligatoria) | `servicio-auth`, `api-gateway`, los 3 microservicios |
| 2 | Autorización por roles RBAC (obligatoria) | `api-gateway` y los 3 microservicios |
| 3 | Limitación de solicitudes (Rate Limiting) | `servicio-auth` (login) |
| 4 | Validación y sanitización de datos | Los 3 microservicios + formularios del frontend |
| 5 | Gestión segura de secretos | `.env` / `.env.example`, `docker-compose.yml` |
| 7 | Restricción de privilegios en bases de datos | `db/postgres-init.sh`, `db/mongo-init.js` |
| 8 | Registro y auditoría de eventos de seguridad | `servicio-auth`, `api-gateway`, microservicios |
| 9 | Protección de contenedores y redes Docker | `Dockerfile` de cada servicio, `docker-compose.yml` |
| 11 | Encabezados HTTP y políticas CORS | `api-gateway` (`application.properties`), `frontend/nginx.conf` |

---

## 1. Autenticación con JWT (obligatoria)
- **Riesgo que mitiga:** cualquiera podía consumir la API sin identificarse.
- **Cómo funciona:**
  1. El usuario inicia sesión en `POST /api/auth/login` (`servicio-auth`). Si las credenciales son correctas, recibe un token JWT firmado con HS256, que dura 1 hora y lleva el usuario (`sub`) y el rol (`rol`).
  2. El **API Gateway** (`security/JwtAuthFilter.java`) revisa la firma y la expiración del token antes de reenviar la petición.
  3. **Cada microservicio vuelve a verificar el token**, porque no confía en las peticiones internas. Se hace en `servicio-cliente/src/middlewares/auth.middleware.ts`, `servicio-producto/middlewares/auth.py` y `servicio-factura/src/guards/auth.guard.ts`. Cuando factura consulta a cliente y a producto, les reenvía el token del usuario.
- Las contraseñas se comparan contra un hash bcrypt (`Bun.password`), nunca en texto plano.

## 2. Autorización por roles RBAC (obligatoria)
| Operación | ADMINISTRADOR | USUARIO |
|---|---|---|
| Consultar clientes, productos y facturas (GET) | ✅ | ✅ |
| Registrar / actualizar / eliminar clientes | ✅ | ❌ 403 |
| Registrar / actualizar / eliminar productos | ✅ | ❌ 403 |
| Registrar facturas y agregar / modificar / eliminar detalles | ✅ | ✅ |
| Modificar (descuento, cliente, fecha) o eliminar una factura | ✅ | ❌ 403 |

Las reglas se aplican en el gateway (`tienePermiso`) y también en cada microservicio (`permitirRoles`, `permitir_roles`, `@Roles`). El frontend además oculta los botones que el rol no puede usar.

## 3. Limitación de solicitudes (Rate Limiting)
- **Riesgo:** ataques de fuerza bruta contra el login.
- **Implementación:** `@fastify/rate-limit` en `servicio-auth/src/routes/auth.router.ts`. Permite máximo 5 intentos por minuto por IP (`LOGIN_MAX_INTENTOS`). Como el servicio está detrás del gateway, toma la IP real del cliente desde `X-Forwarded-For` (`trustProxy`).
- **Respuesta:** `429 Demasiados intentos`.

## 4. Validación y sanitización de datos
- **Riesgo:** inyección de datos maliciosos (`<script>`), campos extra como `"rol":"admin"`, precios negativos y totales manipulados.
- **cliente:** `validarCliente()` hace lista blanca de campos, valida formato de nombre, correo y teléfono, rechaza `<` y `>` y controla que el correo no esté duplicado (409).
- **producto:** `schemas/producto.py` con Pydantic. Usa `extra="forbid"`, `precio >= 0`, `stock >= 0`, longitudes máximas y rechaza `<` y `>`. Responde 422.
- **factura:** DTO con `class-validator` y `ValidationPipe({ whitelist, forbidNonWhitelisted })`. El **subtotal, el total, el IVA y el total a pagar no se reciben**: se calculan en el backend con el precio real del producto. Responde 400.
- **frontend:** los formularios validan antes de enviar y muestran el mensaje de error.

## 5. Gestión segura de secretos
- Ninguna contraseña ni clave está escrita en el código ni en `docker-compose.yml`. Todas vienen del archivo `.env` de la raíz (`${JWT_SECRET}`, `${POSTGRES_PASSWORD}`, etc.).
- `.env` está en `.gitignore`. En el repositorio solo se sube `.env.example`, sin valores reales.
- Los `.dockerignore` excluyen `.env`, así que los secretos no quedan dentro de las imágenes.
- Los servicios no arrancan si falta `JWT_SECRET`, y `servicio-auth` exige que tenga al menos 32 caracteres.

## 7. Restricción de privilegios en bases de datos
- **PostgreSQL:** `servicio-cliente` se conecta con `cliente_app` (sin superusuario, sin `CREATEDB` ni `CREATEROLE`) y solo tiene `CONNECT` sobre la base `cliente`. El usuario `postgres` solo se usa para administrar.
- **MongoDB:** `servicio-factura` usa `factura_app` con rol `readWrite` **solo** en la base `facturas`. El usuario root solo se usa para administrar.
- Los usuarios se crean automáticamente con los scripts de `db/` la primera vez que se crea el volumen.

## 8. Registro y auditoría de eventos de seguridad
Se registran en los logs, con usuario, IP, método y ruta:
- `Login correcto` y `Login fallido` (`servicio-auth`)
- `Acceso sin token`, `Token inválido o expirado` y `Acceso denegado por rol` (gateway y cada microservicio)

Para verlos: `docker compose logs -f api-gateway servicio-auth`

## 9. Protección de contenedores y redes Docker
- Red privada `microservices-network`. **Solo se publican** el frontend (8080) y el API Gateway (3000). Las bases de datos y los microservicios no tienen puertos publicados.
- Todos los contenedores se ejecutan **sin root**: `USER bun`, `USER appuser`, `USER node`, `USER gateway` y `nginx-unprivileged`.
- `security_opt: no-new-privileges:true` en los servicios.
- Imágenes multi-stage (factura, gateway y frontend): la imagen final no tiene herramientas de compilación.

## 11. Encabezados HTTP y políticas CORS
- **Gateway:** el filtro `SecureHeaders` agrega `X-Frame-Options`, `X-Content-Type-Options`, `Strict-Transport-Security`, `X-XSS-Protection` y `Referrer-Policy`. Con CORS solo se permiten los orígenes `http://localhost:5173` y `http://localhost:8080` (`CORS_ORIGINS`).
- **Frontend (nginx):** `Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy` y `server_tokens off`.
- La documentación Swagger solo se publica con `ENVIRONMENT=development`.

---

# Pruebas (Postman o curl, siempre por el gateway)

**1. Obtener los tokens**
```
POST http://localhost:3000/api/auth/login
{ "usuario": "admin", "password": "Admin123*" }        → 200 { token, rol: "ADMINISTRADOR" }
{ "usuario": "usuario", "password": "Usuario123*" }    → 200 { token, rol: "USUARIO" }
{ "usuario": "admin", "password": "incorrecta" }       → 401
```
En Postman: pestaña **Authorization → Bearer Token** y pega el token.

| # | Prueba | Resultado esperado |
|---|---|---|
| 1 | `GET /api/clientes` sin token | 401 Token no enviado |
| 2 | `GET /api/clientes` con un token modificado o expirado | 401 Token inválido o expirado |
| 3 | `GET /api/productos` con el token de USUARIO | 200 ✅ |
| 4 | `POST /api/productos` con el token de USUARIO | 403 No tienes permisos |
| 5 | `POST /api/productos` con el token de ADMINISTRADOR | 201 ✅ |
| 6 | `DELETE /api/facturas/F-001` con el token de USUARIO | 403 |
| 7 | `POST /api/facturas` con el token de USUARIO | 201 ✅ (el usuario sí puede facturar) |
| 8 | 6 intentos de login seguidos en menos de 1 minuto | el 6.º responde 429 |
| 9 | `POST /api/productos` con `"precio": -5` | 422 |
| 10 | `POST /api/productos` con `"nombre": "<script>"` | 422 |
| 11 | `POST /api/facturas` con `"total": 1` (campo no permitido) | 400 property total should not exist |
| 12 | `POST /api/clientes` con un correo ya registrado | 409 |
| 13 | `curl http://localhost:3001` desde tu PC | No conecta (puerto no publicado) |
| 14 | `docker compose exec servicio-cliente whoami` | `bun` (no root) |
| 15 | `curl -I http://localhost:3000/` | Muestra `X-Frame-Options`, `X-Content-Type-Options`, etc. |
| 16 | `docker compose logs api-gateway` después de la prueba 4 | `Acceso denegado por rol: usuario=usuario ...` |
