import fastify from "fastify";
import swagger from "@fastify/swagger";
import swaggerUi from "@fastify/swagger-ui";

import { sequelize } from "./src/config/database";
import { clienteRouter } from "./src/routes/cliente.router";

const PORT = Number(process.env.PORT) || 3001;
const app = fastify({
    logger:true
});

// Documentación OpenAPI / Swagger
// Solo se publica en desarrollo, para no exponer la estructura de la API en producción
if (process.env.ENVIRONMENT === "development") {
    await app.register(swagger, {
        openapi: {
            info: { title: "Servicio Cliente", description: "API de clientes", version: "1.0.0" },
            components: {
                securitySchemes: { bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" } }
            },
            security: [{ bearerAuth: [] }]
        }
    });
    await app.register(swaggerUi, { routePrefix: "/api/clientes/docs" });
}

app.register(clienteRouter, {prefix:"/api"});

const iniciar = async () =>{
  // 1. Encender el servidor
  try{
    await app.listen({
        port: PORT,
        host:"0.0.0.0"
    });
    console.log("Microservicio cliente ejecutando el puerto " + PORT)
  } catch (error) {
      app.log.error(error);
      process.exit(1);
  }

  // 2. Conectar a la base de datos (si falla, el servidor sigue encendido)
  try{
    await sequelize.authenticate();
    await sequelize.sync({ alter: true });
    console.log("Conectado a la base de datos");
  } catch (error) {
      app.log.error("No se pudo conectar a la base de datos. La documentación sigue disponible.");
  }
}

iniciar();