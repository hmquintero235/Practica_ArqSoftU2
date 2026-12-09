import { Sequelize } from "sequelize";
import { databaseConfig } from "./config";

const { url, name, username, password, host, port } = databaseConfig;

if (!url && (!name || !username || !password)) {
    throw new Error("Revisar variables de entorno");
}

// Neon (PostgreSQL en la nube) exige conexión cifrada con SSL
const opciones = {
    dialect: "postgres" as const,
    dialectOptions: {
        ssl: { require: true, rejectUnauthorized: true }
    },
    logging: false
};

// Se quitan los parámetros (?sslmode=...) de la cadena: el SSL ya se configura arriba
export const sequelize = url
    ? new Sequelize(url.split("?")[0]!, opciones)
    : new Sequelize(name!, username!, password!, { ...opciones, host, port });