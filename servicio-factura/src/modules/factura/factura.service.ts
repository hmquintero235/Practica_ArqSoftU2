import { Injectable, NotFoundException, ConflictException, BadRequestException, ServiceUnavailableException } from '@nestjs/common';
import { db } from '../../prisma/db.js';
import { DetalleFactura } from '../../models/detalles-factura.model';
import { ProductoClienteService } from '../../services/producto-cliente.service.js';
import { ClienteService } from '../../services/cliente.service.js';
import { ActualizarFacturaDto, CrearFacturaDto, DetalleDto } from '../../dto/factura.dto.js';

// Porcentaje de IVA (por defecto 15 %)
const IVA = Number(process.env.IVA_PORCENTAJE ?? 0.15);
const redondear = (valor: number) => Math.round(valor * 100) / 100;

@Injectable()
export class FacturaService {
    constructor(
        private readonly productoCliente: ProductoClienteService,
        private readonly clienteService: ClienteService
    ) {}

    // esto es solo de factura

    //Crear
    async crear (data: CrearFacturaDto, token?: string) {
        const factura = await db.orm.Factura.where({codigo: data.codigo}).first();
        if(factura){
            throw new ConflictException("Código ya existente")
        }

        // El cliente debe existir en servicio-cliente
        await this.clienteService.verificarCliente(data.cod_cliente, token);

        // Cada producto debe existir en servicio-producto; el subtotal se calcula con su precio
        const detalles = await this.armarDetalles(data.detalles_factura ?? [], token);
        const descuento = redondear(data.descuento ?? 0);

        return db.orm.Factura.create({
            codigo: data.codigo,
            fecha: new Date(data.fecha),
            cod_cliente: data.cod_cliente,
            descuento,
            detalles_factura: detalles,
            ...this.calcularTotales(detalles, descuento)
        });
    }

    //listar
    async listar () {
        return db.orm.Factura.all();
    }

    //CONSULTAR
    async consultar (codigo: string){
        const factura = await db.orm.Factura.where({codigo: codigo}).first();
        if (!factura){
            throw new NotFoundException("Factura no encontrada")
        }
        return factura;
    }

    //actualizar (PATCH: solo fecha, cliente y descuento; los totales se recalculan)
    async actualizar2(codigo: string, data: ActualizarFacturaDto, token?: string) {
        const factura = await this.consultar(codigo);

        const cambios: Record<string, unknown> = {};
        if (data.fecha) {
            cambios.fecha = new Date(data.fecha);
        }
        if (data.cod_cliente !== undefined) {
            await this.clienteService.verificarCliente(data.cod_cliente, token);
            cambios.cod_cliente = data.cod_cliente;
        }
        if (data.descuento !== undefined) {
            cambios.descuento = redondear(data.descuento);
            Object.assign(cambios, this.calcularTotales(factura.detalles_factura, cambios.descuento as number));
        }
        if (Object.keys(cambios).length === 0) {
            throw new BadRequestException("Envía un campo para actualizar");
        }

        return db.orm.Factura.where({codigo: codigo}).update(cambios);
    }

    //eliminar
    async eliminar(codigo: string) {
        await this.consultar(codigo);
        await db.orm.Factura.where({ codigo }).delete();
        return { mensaje: `Factura eliminada correctamente` };
    }

    //Detalle de factura

    //agregar detalle
    async agregarDetalle(codigo: string, data: DetalleDto, token?: string) {
        const factura = await this.consultar(codigo);
        if (factura.detalles_factura.some(d => d.codigo === data.codigo)) {
            throw new ConflictException('El código de detalle ya existe en esta factura');
        }

        const subtotal = await this.calcularsubtotal(data.cod_producto, data.cantidad, token);
        const detalle = {
            codigo: data.codigo,
            cod_producto: data.cod_producto,
            cantidad: data.cantidad,
            subtotal
        };
        return this.guardarDetalles(factura, [...factura.detalles_factura, detalle]);
    }

    //Patch actualizar detalle (solo la cantidad)
    async actualizarDetalle(codigo: string, codigoDetalle: number, cantidad: number, token?: string) {
        const factura = await this.consultar(codigo);
        const detalle = factura.detalles_factura.find(d => d.codigo === codigoDetalle);
        if (!detalle) {
            throw new NotFoundException('Detalle no encontrado');
        }

        const subtotal = await this.calcularsubtotal(detalle.cod_producto, cantidad, token);
        const detalles = factura.detalles_factura.map(d =>
            d.codigo === codigoDetalle ? { ...d, cantidad, subtotal } : d
        );
        return this.guardarDetalles(factura, detalles);
    }

    //eliminar detalle
    async eliminarDetalle(codigo: string, codigoDetalle: number) {
        const factura = await this.consultar(codigo);
        const detalles = factura.detalles_factura.filter(d => d.codigo !== codigoDetalle);
        if (detalles.length === factura.detalles_factura.length) {
            throw new NotFoundException('Detalle no encontrado');
        }
        return this.guardarDetalles(factura, detalles);
    }

    // calcular subtotal automaticamente (precio x cantidad)
    public async calcularsubtotal(codProducto: number, cantidad: number, token?: string): Promise<number> {
        const producto = await this.productoCliente.consultar(codProducto, token);
        if (!Number.isFinite(producto?.precio) || producto.precio < 0) {
            throw new ServiceUnavailableException('El producto tiene un precio inválido');
        }
        return redondear(producto.precio * cantidad);
    }

    // arma los detalles de una factura nueva calculando el subtotal de cada uno
    private async armarDetalles(datos: DetalleDto[], token?: string): Promise<DetalleFactura[]> {
        const codigos = datos.map(d => d.codigo);
        if (new Set(codigos).size !== codigos.length) {
            throw new BadRequestException('Hay códigos de detalle repetidos');
        }

        const detalles: DetalleFactura[] = [];
        for (const d of datos) {
            detalles.push({
                codigo: d.codigo,
                cod_producto: d.cod_producto,
                cantidad: d.cantidad,
                subtotal: await this.calcularsubtotal(d.cod_producto, d.cantidad, token)
            });
        }
        return detalles;
    }

    // total = suma de subtotales, iva = total x IVA, total a pagar = total + iva - descuento
    private calcularTotales(detalles: readonly DetalleFactura[], descuento: number) {
        const total = redondear(detalles.reduce((suma, d) => suma + d.subtotal, 0));
        const iva = redondear(total * IVA);
        const total_a_pagar = redondear(total + iva - descuento);
        if (total_a_pagar < 0) {
            throw new BadRequestException('El descuento no puede ser mayor al total de la factura');
        }
        return { total, iva, total_a_pagar };
    }

    // guarda los detalles y recalcula los valores de la factura
    private async guardarDetalles(
        factura: Awaited<ReturnType<FacturaService['consultar']>>,
        detalles: DetalleFactura[]
    ) {
        return db.orm.Factura.where({ codigo: factura.codigo }).update({
            detalles_factura: detalles,
            ...this.calcularTotales(detalles, factura.descuento)
        });
    }
}
