import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix("api");

  // Documentación OpenAPI / Swagger
  const config = new DocumentBuilder()
    .setTitle('Servicio Factura')
    .setDescription('API de facturas y detalles de factura')
    .setVersion('1.0.0')
    .build();
  const documento = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/facturas/docs', app, documento, {
    jsonDocumentUrl: 'api/facturas/docs/json',
  });

  await app.listen(process.env.PORT ?? 3003);
}
await bootstrap();