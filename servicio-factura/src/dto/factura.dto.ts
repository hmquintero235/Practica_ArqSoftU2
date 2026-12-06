import { Type } from 'class-transformer';
import {
    ArrayMaxSize, IsArray, IsDateString, IsInt, IsNumber, IsOptional,
    Matches, Max, Min, ValidateNested
} from 'class-validator';

// Datos que llegan para cada detalle (el subtotal NO se recibe: se calcula)
export class DetalleDto {
    @IsInt({ message: 'El código del detalle debe ser un entero' })
    @Min(1) @Max(2147483647)
    codigo: number;

    @IsInt({ message: 'El código del producto debe ser un entero' })
    @Min(1) @Max(2147483647)
    cod_producto: number;

    @IsInt({ message: 'La cantidad debe ser un entero' })
    @Min(1, { message: 'La cantidad debe ser mayor a cero' })
    @Max(10000)
    cantidad: number;
}

export class CrearFacturaDto {
    @Matches(/^[A-Za-z0-9-]{1,20}$/, { message: 'El código solo puede tener letras, números y guiones (máx. 20)' })
    codigo: string;

    @IsDateString({}, { message: 'La fecha debe tener formato AAAA-MM-DD' })
    fecha: string;

    @IsInt({ message: 'El código del cliente debe ser un entero' })
    @Min(1) @Max(2147483647)
    cod_cliente: number;

    @IsOptional()
    @IsNumber({ maxDecimalPlaces: 2 }, { message: 'El descuento debe ser un número' })
    @Min(0, { message: 'El descuento no puede ser negativo' })
    descuento?: number;

    @IsOptional()
    @IsArray()
    @ArrayMaxSize(100)
    @ValidateNested({ each: true })
    @Type(() => DetalleDto)
    detalles_factura?: DetalleDto[];
}

// PATCH factura: solo se pueden cambiar estos campos (los totales se recalculan)
export class ActualizarFacturaDto {
    @IsOptional()
    @IsDateString({}, { message: 'La fecha debe tener formato AAAA-MM-DD' })
    fecha?: string;

    @IsOptional()
    @IsInt() @Min(1) @Max(2147483647)
    cod_cliente?: number;

    @IsOptional()
    @IsNumber({ maxDecimalPlaces: 2 }, { message: 'El descuento debe ser un número' })
    @Min(0, { message: 'El descuento no puede ser negativo' })
    descuento?: number;
}

// PATCH detalle: solo se puede cambiar la cantidad
export class ActualizarDetalleDto {
    @IsInt({ message: 'La cantidad debe ser un entero' })
    @Min(1, { message: 'La cantidad debe ser mayor a cero' })
    @Max(10000)
    cantidad: number;
}
