import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';
import * as fs from 'fs/promises';
import { AppModule } from './app.module';
import cookieParser from 'cookie-parser';
import 'reflect-metadata';
 import * as express from 'express'


async function bootstrap() {
  console.log('Entrando a bootstrap...');
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // Asegurar carpeta de uploads y servirla en /uploads
  const uploadsDir = join(__dirname, '..', 'uploads');
  await fs.mkdir(uploadsDir, { recursive: true });
  app.useStaticAssets(uploadsDir, { prefix: '/uploads/' });

  console.log('App creada');
  app.use(cookieParser()); // <--- ¡Esto es vital!
  app.enableCors({
    origin: 'http://localhost:4321', //puerto de Astro
    credentials: true, // Permitir envío de cookies
  });
  app.use('/uploads', express.static(join(process.cwd(), 'uploads')));
  await app.listen(process.env.PORT || 3010);
  //para estar seguro:
  console.log(`🚀 Servidor listo en: http://localhost:${process.env.PORT || 3010}`);
}

bootstrap();
