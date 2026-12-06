import {Injectable, BadRequestException, NotFoundException, ServiceUnavailableException} from '@nestjs/common';
import 'dotenv/config';

@Injectable()
export class ClienteService {
    private readonly url = process.env.CLIENTE_SERVICE_URL ?? process.env.URL_CLIENTES;

    // Se reenvía el token del usuario: servicio-cliente no confía en peticiones internas sin token
    async verificarCliente(codigo: number, token?: string): Promise<void> {
        if (!Number.isInteger(codigo) || codigo <= 0 || codigo > 2147483647) {
            throw new BadRequestException('Código de cliente inválido');
        }
        const respuesta = await fetch(`${this.url}/${codigo}`, {
            headers: token ? { Authorization: token } : {},
            signal: AbortSignal.timeout(5000)
        }).catch(() => {
            throw new ServiceUnavailableException('Servicio de clientes no disponible');
        });
        if (respuesta.status === 404) {
            throw new NotFoundException(`El cliente con código ${codigo} no existe`);
        }
        if (!respuesta.ok) {
            throw new ServiceUnavailableException('No se pudo verificar el cliente');
        }
    }
}
