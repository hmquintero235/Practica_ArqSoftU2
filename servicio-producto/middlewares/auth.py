import logging
import os

import jwt
from dotenv import load_dotenv
from fastapi import Depends, HTTPException, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

load_dotenv()

JWT_SECRET = os.getenv("JWT_SECRET")
if not JWT_SECRET:
    raise RuntimeError("Revisar variable de entorno JWT_SECRET")

logger = logging.getLogger("seguridad")
esquema_bearer = HTTPBearer(auto_error=False)


# 1. Verifica que la petición traiga un token JWT válido
#    (el servicio no confía en las peticiones internas: siempre revisa el token)
def verificar_token(request: Request, credenciales: HTTPAuthorizationCredentials | None = Depends(esquema_bearer)):
    if credenciales is None:
        logger.warning("Acceso sin token: %s %s", request.method, request.url.path)
        raise HTTPException(status_code=401, detail="Token no enviado")

    try:
        payload = jwt.decode(credenciales.credentials, JWT_SECRET, algorithms=["HS256"])
    except jwt.PyJWTError:
        logger.warning("Token inválido o expirado: %s %s", request.method, request.url.path)
        raise HTTPException(status_code=401, detail="Token inválido o expirado")

    return {"usuario": payload.get("sub"), "rol": payload.get("rol")}


# 2. Verifica que el rol del usuario tenga permiso para la operación
def permitir_roles(*roles: str):
    def verificar_rol(request: Request, usuario: dict = Depends(verificar_token)):
        if usuario["rol"] not in roles:
            logger.warning("Acceso denegado por rol: %s %s %s", usuario["usuario"], request.method, request.url.path)
            raise HTTPException(status_code=403, detail="No tienes permisos para esta operación")
        return usuario

    return verificar_rol
