import { Op } from "sequelize";
import { Cliente } from "../models/cliente.model";

export type DatosCliente = {
    nombre: string;
    correo: string;
    direccion?: string;
    telefono?: string;
};

export function obtenerClientes() {
    return Cliente.findAll({ order: [["codigo", "ASC"]] });
}

export function obtenerClienteId(id: number) {
    return Cliente.findByPk(id);
}

// Busca si el correo ya está registrado (sin contar al cliente que se está editando)
export function buscarCorreo(correo: string, excluirId?: number) {
    return Cliente.findOne({
        where: excluirId
            ? { correo, codigo: { [Op.ne]: excluirId } }
            : { correo }
    });
}

export function crearCliente(data: DatosCliente) {
    return Cliente.create(data);
}

export async function actualizarCliente(id: number, data: Partial<DatosCliente>) {
    const [, clientes] = await Cliente.update(data, {
        where: { codigo: id },
        returning: true
    });

    return clientes[0] ?? null;
}

export function eliminarCliente(id: number) {
    return Cliente.destroy({ where: { codigo: id } });
}
