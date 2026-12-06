import type { FastifyReply, FastifyRequest } from "fastify";
import { jwtVerify } from "jose";
import { jwtConfig } from "../config/config";

export type Rol = "ADMINISTRADOR" | "USUARIO";
export type UsuarioToken = { usuario: string; rol: Rol };

if (!jwtConfig.secret) {
    throw new Error("Revisar variable de entorno JWT_SECRET");
}

const clave = new TextEncoder().encode(jwtConfig.secret);

// 1. Verifica que la petición traiga un token JWT válido
//    (el servicio no confía en las peticiones internas: siempre revisa el token)
export async function verificarToken(req: FastifyRequest, res: FastifyReply) {
    const cabecera = req.headers.authorization;

    if (!cabecera || !cabecera.startsWith("Bearer ")) {
        req.log.warn({ ip: req.ip, url: req.url }, "Acceso sin token");
        return res.code(401).send({ mensaje: "Token no enviado" });
    }

    try {
        const { payload } = await jwtVerify(cabecera.slice(7), clave, { algorithms: ["HS256"] });
        (req as FastifyRequest & { usuario: UsuarioToken }).usuario = {
            usuario: String(payload.sub),
            rol: payload.rol as Rol
        };
    } catch {
        req.log.warn({ ip: req.ip, url: req.url }, "Token inválido o expirado");
        return res.code(401).send({ mensaje: "Token inválido o expirado" });
    }
}

// 2. Verifica que el rol del usuario tenga permiso para la operación
export function permitirRoles(...roles: Rol[]) {
    return async (req: FastifyRequest, res: FastifyReply) => {
        const { usuario } = req as FastifyRequest & { usuario?: UsuarioToken };

        if (!usuario || !roles.includes(usuario.rol)) {
            req.log.warn({ usuario: usuario?.usuario, url: req.url, metodo: req.method }, "Acceso denegado por rol");
            return res.code(403).send({ mensaje: "No tienes permisos para esta operación" });
        }
    };
}
