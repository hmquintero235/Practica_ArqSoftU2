import { Injectable, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import {Producto} from '../models/producto.model.js';
import 'dotenv/config';

@Injectable()
export class ProductoClienteService{
    private readonly url = process.env.PRODUCTO_SERVICE_URL ?? process.env.PRODUCTO_URL;

    // Se reenvía el token del usuario: servicio-producto no confía en peticiones internas sin token
    async consultar(codigo:number, token?: string): Promise <Producto> {
        const respuesta = await fetch(`${this.url}/${codigo}`, {
            headers: token ? { Authorization: token } : {},
            signal: AbortSignal.timeout(5000)
        }).catch(() => {
            throw new ServiceUnavailableException('Servicio de productos no disponible');
        });
        if (respuesta.status == 404){
            throw new NotFoundException(`El producto con código ${codigo} no existe`);
        }
        if (!respuesta.ok) {
            throw new ServiceUnavailableException("No se pudo consultar el producto");
        }
        return await respuesta.json() as Producto;
    }
}
