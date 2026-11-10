// interfaz que representa los datos del usuario que nos devuelve el backend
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

// formato de respuesta que devuelven los endpoints /auth/login y /auth/registro
export interface RespuestaAuth {
  mensaje: string;
  usuario: Usuario;
}

