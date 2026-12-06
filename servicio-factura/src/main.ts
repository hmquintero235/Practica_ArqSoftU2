import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix("api");

  // Validación y sanitización: solo se aceptan los campos definidos en los DTO
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  }));

  // Documentación OpenAPI / Swagger (solo en desarrollo)
  if (process.env.ENVIRONMENT === 'development') {
    const config = new DocumentBuilder()
      .setTitle('Servicio Factura')
      .setDescription('API de facturas y detalles de factura')
      .setVersion('1.0.0')
      .addBearerAuth()
      .build();
    const documento = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('api/facturas/docs', app, documento, {
      jsonDocumentUrl: 'api/facturas/docs/json',
    });
  }

  await app.listen(process.env.PORT ?? 3003, '0.0.0.0');
}
await bootstrap();
