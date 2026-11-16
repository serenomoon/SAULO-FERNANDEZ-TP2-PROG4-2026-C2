import * as dns from 'dns';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';

// configuramos dns publicos para evitar el bloqueo de consultas srv de mongodb atlas en windows
dns.setServers(['8.8.8.8', '1.1.1.1']);

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // habilitamos cors para que el frontend de angular pueda comunicarse con la api
  app.enableCors();

  // activamos el filtro global de validacion para todos los dtos
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // limpia campos que no esten declarados en el dto
      forbidNonWhitelisted: true, // devuelve 400 si mandan campos extra no permitidos
      transform: true, // transforma los tipos automaticamente (ej. de texto a fecha)
    }),
  );

  await app.listen(process.env.PORT ?? 3000);
}
void bootstrap();
