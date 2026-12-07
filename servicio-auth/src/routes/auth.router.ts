import type { FastifyInstance } from "fastify";
import { validarCredenciales, generarToken } from "../controllers/auth.controller";

type DatosLogin = { usuario: string; password: string };

function validarLogin(body: unknown): { datos: DatosLogin } | { mensaje: string } {
    if (typeof body !== "object" || body === null || Array.isArray(body)) {
        return { mensaje: "Envía un objeto JSON con usuario y password" };
    }

    const { usuario, password } = body as Record<string, unknown>;

    if (typeof usuario !== "string" || !/^[a-zA-Z0-9._-]{3,30}$/.test(usuario)) {
        return { mensaje: "El usuario debe tener de 3 a 30 caracteres (letras, números, punto, guion)" };
    }
    if (typeof password !== "string" || password.length < 6 || password.length > 100) {
        return { mensaje: "La contraseña debe tener de 6 a 100 caracteres" };
    }

    return { datos: { usuario, password } };
}

export const authRouter = async (app: FastifyInstance) => {
    // Limitación de solicitudes: máximo 5 intentos de login por minuto por IP (evita fuerza bruta)
    app.post("/auth/login", {
            
        schema: {
            body: {
                type: "object",
                properties: {
                    usuario: { type: "string", examples: ["admin"] },
                    password: { type: "string", examples: ["Admin123*"] }
                }
            }
        },
      
        config: {
            rateLimit: { max: Number(process.env.LOGIN_MAX_INTENTOS || 5), timeWindow: "1 minute" }
        }
    }, async (req, res) => {
        const resultado = validarLogin(req.body);
        if ("mensaje" in resultado) {
            return res.code(400).send(resultado);
        }

        const usuario = await validarCredenciales(resultado.datos.usuario, resultado.datos.password);
        if (!usuario) {
            // Auditoría: se registran los intentos fallidos
            req.log.warn({ usuario: resultado.datos.usuario, ip: req.ip }, "Login fallido");
            return res.code(401).send({ mensaje: "Usuario o contraseña incorrectos" });
        }

        req.log.info({ usuario: usuario.usuario, rol: usuario.rol, ip: req.ip }, "Login correcto");
        const token = await generarToken(usuario);

        return { token, usuario: usuario.usuario, rol: usuario.rol };
    });
};
