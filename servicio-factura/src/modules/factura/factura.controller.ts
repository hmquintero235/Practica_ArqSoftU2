import { Controller, Get, Post, Patch, Delete, Param, Body, ParseIntPipe, Headers, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { FacturaService } from './factura.service.js';
import { ActualizarDetalleDto, ActualizarFacturaDto, CrearFacturaDto, DetalleDto } from '../../dto/factura.dto.js';
import { AuthGuard } from '../../guards/auth.guard.js';
import { Roles } from '../../guards/roles.decorator.js';

// Todas las rutas necesitan token. ADMINISTRADOR y USUARIO pueden facturar;
// solo ADMINISTRADOR puede modificar o eliminar una factura completa.
@ApiTags('Facturas')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller('facturas')
export class FacturaController {
    constructor(private readonly facturaService: FacturaService){}

    @Get()
    listar(){
        return this.facturaService.listar();
    }

    @Get(':codigo')
    consultar(@Param('codigo')codigo: string){
        return this.facturaService.consultar(codigo);
    }

    @Post()
    crear(@Body() data: CrearFacturaDto, @Headers('authorization') token: string) {
        return this.facturaService.crear(data, token);
    }

    @Patch(':codigo')
    @Roles('ADMINISTRADOR')
    actualizar(@Param('codigo') codigo: string, @Body() data: ActualizarFacturaDto, @Headers('authorization') token: string) {
        return this.facturaService.actualizar2(codigo, data, token);
    }

    @Delete(':codigo')
    @Roles('ADMINISTRADOR')
    eliminar(@Param('codigo') codigo: string) {
        return this.facturaService.eliminar(codigo);
    }

    @Post(':codigo/detalles')
    agregarDetalle(
        @Param('codigo') codigo: string, @Body() data: DetalleDto, @Headers('authorization') token: string) {
        return this.facturaService.agregarDetalle(codigo, data, token);
    }

    @Delete(':codigo/detalles/:detalleId')
    eliminarDetalle(
        @Param('codigo') codigo: string,
        @Param('detalleId', ParseIntPipe) detalleId: number
    ) {
        return this.facturaService.eliminarDetalle(codigo, detalleId);
    }

    @Patch(':codigo/detalles/:codigoDetalle')
    actualizarDetalle(
        @Param('codigo') codigo: string,
        @Param('codigoDetalle', ParseIntPipe) codigoDetalle: number,
        @Body() data: ActualizarDetalleDto,
        @Headers('authorization') token: string
    ) {
        return this.facturaService.actualizarDetalle(codigo, codigoDetalle, data.cantidad, token);
    }
}
