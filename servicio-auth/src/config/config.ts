import dotenv from "dotenv";

dotenv.config();

export type Rol = "ADMINISTRADOR" | "USUARIO";

// Clave para firmar los tokens JWT (la misma que usan el gateway y los microservicios)
export const jwtConfig = {
    secret: process.env.JWT_SECRET,
    expiracion: process.env.JWT_EXPIRACION || "1h"
};

// Usuarios del sistema: se leen de variables de entorno, nunca se escriben en el código
export const usuariosConfig: { usuario?: string; password?: string; rol: Rol }[] = [
    { usuario: process.env.ADMIN_USUARIO, password: process.env.ADMIN_PASSWORD, rol: "ADMINISTRADOR" },
    { usuario: process.env.USER_USUARIO, password: process.env.USER_PASSWORD, rol: "USUARIO" }
];
