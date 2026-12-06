import { CanActivate, ExecutionContext, ForbiddenException, Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { jwtVerify } from 'jose';
import 'dotenv/config';
import { ROLES_KEY, Rol } from './roles.decorator.js';

const secreto = process.env.JWT_SECRET;
if (!secreto) {
    throw new Error('Revisar variable de entorno JWT_SECRET');
}
const clave = new TextEncoder().encode(secreto);

@Injectable()
export class AuthGuard implements CanActivate {
    private readonly logger = new Logger('Seguridad');

    constructor(private readonly reflector: Reflector) {}

    async canActivate(context: ExecutionContext): Promise<boolean> {
        const req = context.switchToHttp().getRequest();
        const cabecera: string | undefined = req.headers['authorization'];

        // 1. Verifica que la petición traiga un token JWT válido
        //    (el servicio no confía en las peticiones internas: siempre revisa el token)
        if (!cabecera || !cabecera.startsWith('Bearer ')) {
            this.logger.warn(`Acceso sin token: ${req.method} ${req.url}`);
            throw new UnauthorizedException('Token no enviado');
        }

        try {
            const { payload } = await jwtVerify(cabecera.slice(7), clave, { algorithms: ['HS256'] });
            req.usuario = { usuario: String(payload.sub), rol: payload.rol as Rol };
        } catch {
            this.logger.warn(`Token inválido o expirado: ${req.method} ${req.url}`);
            throw new UnauthorizedException('Token inválido o expirado');
        }

        // 2. Verifica que el rol tenga permiso (si el endpoint tiene @Roles)
        const roles = this.reflector.getAllAndOverride<Rol[]>(ROLES_KEY, [
            context.getHandler(),
            context.getClass(),
        ]);
        if (roles && !roles.includes(req.usuario.rol)) {
            this.logger.warn(`Acceso denegado por rol: ${req.usuario.usuario} ${req.method} ${req.url}`);
            throw new ForbiddenException('No tienes permisos para esta operación');
        }

        return true;
    }
}
