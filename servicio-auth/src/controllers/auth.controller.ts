import { SignJWT } from "jose";
import { jwtConfig, usuariosConfig } from "../config/config";
import type { Rol } from "../config/config";

type Usuario = { usuario: string; hash: string; rol: Rol };

if (!jwtConfig.secret || jwtConfig.secret.length < 32) {
    throw new Error("Revisar variable de entorno JWT_SECRET (mínimo 32 caracteres)");
}
if (usuariosConfig.some(u => !u.usuario || !u.password)) {
    throw new Error("Revisar variables de entorno de usuarios (ADMIN_USUARIO, ADMIN_PASSWORD, USER_USUARIO, USER_PASSWORD)");
}

const clave = new TextEncoder().encode(jwtConfig.secret);

// Las contraseñas se guardan en memoria solo como hash (bcrypt), nunca en texto plano
const usuarios: Usuario[] = await Promise.all(
    usuariosConfig.map(async u => ({
        usuario: u.usuario!,
        hash: await Bun.password.hash(u.password!, { algorithm: "bcrypt", cost: 10 }),
        rol: u.rol
    }))
);

// Hash de relleno: se compara aunque el usuario no exista, para no revelar qué usuarios existen
const hashFalso = await Bun.password.hash("usuario-inexistente", { algorithm: "bcrypt", cost: 10 });

export async function validarCredenciales(usuario: string, password: string) {
    const encontrado = usuarios.find(u => u.usuario === usuario);
    const valido = await Bun.password.verify(password, encontrado?.hash ?? hashFalso);

    return valido && encontrado ? encontrado : null;
}

export function generarToken(usuario: Usuario) {
    return new SignJWT({ rol: usuario.rol })
        .setProtectedHeader({ alg: "HS256", typ: "JWT" })
        .setSubject(usuario.usuario)
        .setIssuedAt()
        .setExpirationTime(jwtConfig.expiracion)
        .sign(clave);
}
