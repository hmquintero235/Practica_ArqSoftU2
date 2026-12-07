import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { obtenerClienteId, obtenerClientes, crearCliente, actualizarCliente, eliminarCliente, buscarCorreo } from "../controllers/cliente.controler";
import type { DatosCliente } from "../controllers/cliente.controler";
import { verificarToken, permitirRoles } from "../middlewares/auth.middleware";

type ParamsCliente = { id: string };
type ValidacionCliente = { datos: Partial<DatosCliente> } | { mensaje: string };

function leerId(valor: string): number | null {
    const id = Number(valor);

    if (!/^\d+$/.test(valor) || id < 1 || id > 2147483647) {
        return null;
    }

    return id;
}

function validarCliente(body: unknown): ValidacionCliente {
    if (typeof body !== "object" || body === null || Array.isArray(body)) {
        return { mensaje: "Envía un objeto JSON con los datos del cliente" };
    }

    const campos = ["nombre", "correo", "direccion", "telefono"];
    if (Object.keys(body).some(campo => !campos.includes(campo))) {
        return { mensaje: "Solo se permiten nombre, correo, direccion y telefono" };
    }

    const { nombre, correo, direccion, telefono } = body as Record<string, unknown>;
    const datos: Partial<DatosCliente> = {};

    if (nombre !== undefined) {
        const texto = typeof nombre === "string" ? nombre.trim() : "";
        const patronNombre = /^\p{L}[\p{L}\p{M}]*(?:[ '’-]\p{L}[\p{L}\p{M}]*)*$/u;

        if (texto.length < 2 || texto.length > 80 || !patronNombre.test(texto)) {
            return { mensaje: "El nombre debe tener de 2 a 80 caracteres y usar letras, espacios, guiones o apóstrofos" };
        }

        datos.nombre = texto;
    }

    if (correo !== undefined) {
        const texto = typeof correo === "string" ? correo.trim().toLowerCase() : "";

        if (texto.length > 120 || !/^[^\s@<>()]+@[^\s@<>()]+\.[a-z]{2,}$/.test(texto)) {
            return { mensaje: "El correo no tiene un formato válido" };
        }

        datos.correo = texto;
    }

    if (direccion !== undefined) {
        const texto = typeof direccion === "string" ? direccion.trim() : "";

        if (texto.length < 3 || texto.length > 150 || /[<>]/.test(texto)) {
            return { mensaje: "La dirección debe tener de 3 a 150 caracteres y no puede contener < o >" };
        }

        datos.direccion = texto;
    }

    if (telefono !== undefined) {
        if (typeof telefono !== "string" || !/^\d{10}$/.test(telefono)) {
            return { mensaje: "El teléfono debe enviarse como texto y contener exactamente 10 dígitos" };
        }

        datos.telefono = telefono;
    }

    return { datos };
}

export const clienteRouter = async (app: FastifyInstance) => {
    // Todas las rutas de clientes necesitan un token válido
    app.addHook("preHandler", verificarToken);

    const soloAdmin = { preHandler: permitirRoles("ADMINISTRADOR") };

    // Esquema del body para que Swagger muestre el cuadro "Request body" (la validación real está en validarCliente)
    const conBody = {
        ...soloAdmin,
        schema: {
            body: {
                type: "object",
                properties: {
                    nombre: { type: "string", examples: ["Helem Quintero"] },
                    correo: { type: "string", examples: ["hmquintero@espe.edu.ec"] },
                    direccion: { type: "string", examples: ["Km 23"] },
                    telefono: { type: "string", examples: ["0961802045"] }
                }
            }
        }
    };

    app.get("/clientes", obtenerClientes);

    app.get<{ Params: ParamsCliente }>("/clientes/:id", async (req, res) => {
        const id = leerId(req.params.id);
        if (id === null) {
            return res.code(400).send({ mensaje: "El ID debe ser un entero positivo válido" });
        }

        const cliente = await obtenerClienteId(id);
        if (!cliente) {
            return res.code(404).send({ mensaje: "Cliente no encontrado" });
        }

        return cliente;
    });

    app.post("/clientes", conBody, async (req, res) => {
        const resultado = validarCliente(req.body);
        if ("mensaje" in resultado) {
            return res.code(400).send(resultado);
        }

        const { nombre, correo, ...otrosDatos } = resultado.datos;
        if (nombre === undefined || correo === undefined) {
            return res.code(400).send({ mensaje: "El nombre y el correo son obligatorios" });
        }

        if (await buscarCorreo(correo)) {
            return res.code(409).send({ mensaje: "Ya existe un cliente con ese correo" });
        }

        const cliente = await crearCliente({ nombre, correo, ...otrosDatos });
        return res.code(201).send(cliente);
    });

    // Actualizar (PATCH: solo los campos que lleguen). Se mantiene PUT por compatibilidad.
    const actualizar = async (req: FastifyRequest<{ Params: ParamsCliente }>, res: FastifyReply) => {
        const id = leerId(req.params.id);
        if (id === null) {
            return res.code(400).send({ mensaje: "El ID debe ser un entero positivo válido" });
        }

        const resultado = validarCliente(req.body);
        if ("mensaje" in resultado) {
            return res.code(400).send(resultado);
        }
        if (Object.keys(resultado.datos).length === 0) {
            return res.code(400).send({ mensaje: "Envía un campo para actualizar" });
        }

        if (resultado.datos.correo && await buscarCorreo(resultado.datos.correo, id)) {
            return res.code(409).send({ mensaje: "Ya existe un cliente con ese correo" });
        }

        const cliente = await actualizarCliente(id, resultado.datos);
        if (!cliente) {
            return res.code(404).send({ mensaje: "Cliente no encontrado" });
        }

        return cliente;
    };

    app.patch<{ Params: ParamsCliente }>("/clientes/:id", conBody, actualizar);
    app.put<{ Params: ParamsCliente }>("/clientes/:id", conBody, actualizar);

    app.delete<{ Params: ParamsCliente }>("/clientes/:id", soloAdmin, async (req, res) => {
        const id = leerId(req.params.id);
        if (id === null) {
            return res.code(400).send({ mensaje: "El ID debe ser un entero positivo válido" });
        }

        const eliminados = await eliminarCliente(id);
        if (eliminados === 0) {
            return res.code(404).send({ mensaje: "Cliente no encontrado" });
        }

        return { mensaje: "Cliente eliminado correctamente" };
    });
};