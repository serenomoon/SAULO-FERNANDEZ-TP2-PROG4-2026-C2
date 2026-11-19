import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { Usuario } from '../../usuarios/schemas/usuario.schema';

export type PublicacionDocument = Publicacion & Document;

@Schema({ _id: true, timestamps: true })
export class ComentarioAsociado {
  _id?: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: Usuario.name, required: true })
  usuario: Types.ObjectId;

  @Prop({ required: true, trim: true })
  mensaje: string;

  @Prop({ default: false })
  modificado: boolean;

  @Prop({ default: Date.now })
  createdAt: Date;

  updatedAt?: Date;
}

export const ComentarioAsociadoSchema =
  SchemaFactory.createForClass(ComentarioAsociado);

@Schema({
  timestamps: true,
})
export class Publicacion {
  @Prop({ required: true, trim: true })
  titulo: string;

  @Prop({ required: true, trim: true })
  descripcion: string;

  @Prop({ type: String, default: null })
  imagenUrl: string | null;

  @Prop({ type: Types.ObjectId, ref: Usuario.name, required: true })
  usuario: Types.ObjectId;

  @Prop({ type: [{ type: Types.ObjectId, ref: Usuario.name }], default: [] })
  likes: Types.ObjectId[];

  @Prop({ default: 0 })
  cantidadLikes: number;

  @Prop({ type: [ComentarioAsociadoSchema], default: [] })
  comentarios: ComentarioAsociado[];

  @Prop({ default: true })
  activo: boolean;
}

export const PublicacionSchema = SchemaFactory.createForClass(Publicacion);
