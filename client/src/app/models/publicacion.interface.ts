import { Usuario } from './usuario.interface';

// datos del autor populados desde mongodb
export type AutorPublicacion = Pick<
  Usuario,
  '_id' | 'nombre' | 'apellido' | 'nombreUsuario' | 'fotoPerfilUrl' | 'perfil'
>;

// estructura de lectura para los comentarios asociados a una publicacion
export interface ComentarioPublicacion {
  _id?: string;
  usuario?: AutorPublicacion;
  mensaje: string;
  createdAt?: string;
}

// estructura de una publicacion devuelta por el backend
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

// respuesta paginada del endpoint GET /publicaciones
export interface RespuestaListadoPublicaciones {
  publicaciones: Publicacion[];
  total: number;
  offset: number;
  limit: number;
}
