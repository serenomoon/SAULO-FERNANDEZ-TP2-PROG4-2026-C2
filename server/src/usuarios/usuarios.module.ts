import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Usuario, UsuarioSchema } from './schemas/usuario.schema';
import { UsuariosService } from './usuarios.service';

@Module({
  // registramos el modelo de usuario para este modulo
  imports: [
    MongooseModule.forFeature([{ name: Usuario.name, schema: UsuarioSchema }]),
  ],
  // declaramos el servicio para que nest sepa crearlo
  providers: [UsuariosService],
  // lo exportamos para que otros modulos (como auth) puedan usarlo
  exports: [UsuariosService, MongooseModule],
})
export class UsuariosModule {}
