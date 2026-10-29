import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type UsuarioDocument = Usuario & Document;

// definimos los roles posibles que pide la catedra
export enum PerfilUsuario {
  USUARIO = 'usuario',
  ADMINISTRADOR = 'administrador',
}

// esquema de mongoose para la coleccion de usuarios
// con tojson borramos la contrasena para no filtrarla al cliente
@Schema({
  timestamps: true,
  toJSON: {
    transform: (doc, ret: any) => {
      delete ret.password;
      return ret;
    },
  },
})
export class Usuario {
  @Prop({ required: true, trim: true })
  nombre: string;

  @Prop({ required: true, trim: true })
  apellido: string;

  // el correo debe ser unico y guardarse en minusculas
  @Prop({ required: true, unique: true, lowercase: true, trim: true })
  correo: string;

  // el nombre de usuario tambien debe ser unico
  @Prop({ required: true, unique: true, lowercase: true, trim: true })
  nombreUsuario: string;

  // aca se guarda la contrasena encriptada con bcrypt
  @Prop({ required: true })
  password: string;

  @Prop({ required: true })
  fechaNacimiento: Date;

  @Prop({ required: true, trim: true })
  descripcionBreve: string;

  // url publica donde se puede ver la foto que subio
  @Prop({ required: true })
  fotoPerfilUrl: string;

  // perfil por defecto usuario pero editable a administrador
  @Prop({
    type: String,
    enum: Object.values(PerfilUsuario),
    default: PerfilUsuario.USUARIO,
  })
  perfil: PerfilUsuario;

  // para la baja logica
  @Prop({ default: true })
  activo: boolean;
}

export const UsuarioSchema = SchemaFactory.createForClass(Usuario);
