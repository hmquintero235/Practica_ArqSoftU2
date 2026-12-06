import { SetMetadata } from '@nestjs/common';

export type Rol = 'ADMINISTRADOR' | 'USUARIO';

// Indica qué roles pueden usar un endpoint. Ej: @Roles('ADMINISTRADOR')
export const ROLES_KEY = 'roles';
export const Roles = (...roles: Rol[]) => SetMetadata(ROLES_KEY, roles);
