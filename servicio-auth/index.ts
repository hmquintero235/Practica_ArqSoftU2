import fastify from "fastify";
import rateLimit from "@fastify/rate-limit";
import swagger from "@fastify/swagger";
import swaggerUi from "@fastify/swagger-ui";

import { authRouter } from "./src/routes/auth.router";

const PORT = Number(process.env.PORT) || 3004;
const app = fastify({
    logger: true,
    // Detrás del gateway: toma la IP real del cliente desde X-Forwarded-For
    trustProxy: true
});

// Limitación de solicitudes (se activa en las rutas que lo indiquen)
await app.register(rateLimit, {
    global: false,
    errorResponseBuilder: (_req, contexto) => ({
        statusCode: 429,
        mensaje: `Demasiados intentos. Intenta de nuevo en ${contexto.after}`
    })
});

// Documentación OpenAPI / Swagger (solo en desarrollo)
if (process.env.ENVIRONMENT === "development") {
    await app.register(swagger, {
        openapi: {
            info: { title: "Servicio Auth", description: "Inicio de sesión y emisión de JWT", version: "1.0.0" }
        }
    });
    await app.register(swaggerUi, { routePrefix: "/api/auth/docs" });
}

app.register(authRouter, { prefix: "/api" });

const iniciar = async () => {
    try {
        await app.listen({
            port: PORT,
            host: "0.0.0.0"
        });
        console.log("Microservicio auth ejecutando el puerto " + PORT);
    } catch (error) {
        app.log.error(error);
        process.exit(1);
    }
};

iniciar();