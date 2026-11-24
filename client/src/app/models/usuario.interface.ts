export interface Usuario {
  _id: string;
  nombre: string;
  apellido: string;
  correo: string;
  nombreUsuario: string;
  fechaNacimiento: string;
  descripcionBreve: string;
  fotoPerfilUrl: string;
  perfil: 'usuario' | 'administrador';
  activo: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface RespuestaAuth {
  mensaje: string;
  usuario: Usuario;
  token?: string;
}

export interface RespuestaAutorizar {
  valido: boolean;
  usuario: Usuario;
}

export interface RespuestaRefrescar {
  mensaje: string;
  token: string;
  usuario: Usuario;
}
