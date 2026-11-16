import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { Usuario } from '../../usuarios/schemas/usuario.schema';

export type PublicacionDocument = Publicacion & Document;

// subesquema de lectura para los comentarios asociados a una publicacion
@Schema({ _id: true, timestamps: true })
export class ComentarioAsociado {
  @Prop({ type: Types.ObjectId, ref: Usuario.name, required: true })
  usuario: Types.ObjectId;

  @Prop({ required: true, trim: true })
  mensaje: string;

  @Prop({ default: Date.now })
  createdAt: Date;
}

export const ComentarioAsociadoSchema =
  SchemaFactory.createForClass(ComentarioAsociado);

// esquema de mongoose para la coleccion de publicaciones
@Schema({
  timestamps: true,
})
export class Publicacion {
  @Prop({ required: true, trim: true })
  titulo: string;

  @Prop({ required: true, trim: true })
  descripcion: string;

  // la imagen es opcional al crear una publicacion (indicamos type: String explicitamente)
  @Prop({ type: String, default: null })
  imagenUrl: string | null;

  // referencia al usuario creador para poder usar populate()
  @Prop({ type: Types.ObjectId, ref: Usuario.name, required: true })
  usuario: Types.ObjectId;

  // lista de ids de usuarios que dieron me gusta (evita likes duplicados)
  @Prop({ type: [{ type: Types.ObjectId, ref: Usuario.name }], default: [] })
  likes: Types.ObjectId[];

  // contador numerico sincronizado atomicamente para ordenar rapido en mongodb
  @Prop({ default: 0 })
  cantidadLikes: number;

  // comentarios asociados a la publicacion (para su lectura en mi perfil)
  @Prop({ type: [ComentarioAsociadoSchema], default: [] })
  comentarios: ComentarioAsociado[];

  // bandera para baja logica (false = eliminada)
  @Prop({ default: true })
  activo: boolean;
}

export const PublicacionSchema = SchemaFactory.createForClass(Publicacion);
