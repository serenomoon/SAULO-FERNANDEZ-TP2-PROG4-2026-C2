import { Usuario } from './usuario.interface';

export type AutorPublicacion = Pick<
  Usuario,
  '_id' | 'nombre' | 'apellido' | 'nombreUsuario' | 'fotoPerfilUrl' | 'perfil'
>;

export interface ComentarioPublicacion {
  _id?: string;
  usuario?: AutorPublicacion;
  mensaje: string;
  modificado?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface Publicacion {
  _id: string;
  titulo: string;
  descripcion: string;
  imagenUrl: string | null;
  usuario: AutorPublicacion;
  likes: string[];
  cantidadLikes: number;
  comentarios?: ComentarioPublicacion[];
  activo: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface RespuestaListadoPublicaciones {
  publicaciones: Publicacion[];
  total: number;
  offset: number;
  limit: number;
}

export interface RespuestaComentariosPaginados {
  comentarios: ComentarioPublicacion[];
  total: number;
  offset: number;
  limit: number;
  hayMas: boolean;
}
