import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Usuario } from '../models/usuario.interface';
import { environment } from '../../environments/environment';

export interface RespuestaListadoUsuarios {
  usuarios: Usuario[];
}

export interface RespuestaAccionUsuario {
  mensaje: string;
  usuario: Usuario;
}

@Injectable({
  providedIn: 'root',
})
export class UsuariosService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/usuarios`;

  listarUsuarios(): Observable<RespuestaListadoUsuarios> {
    return this.http.get<RespuestaListadoUsuarios>(this.apiUrl);
  }

  crearUsuario(datos: FormData): Observable<RespuestaAccionUsuario> {
    return this.http.post<RespuestaAccionUsuario>(this.apiUrl, datos);
  }

  deshabilitarUsuario(id: string): Observable<RespuestaAccionUsuario> {
    return this.http.delete<RespuestaAccionUsuario>(`${this.apiUrl}/${id}`);
  }

  habilitarUsuario(id: string): Observable<RespuestaAccionUsuario> {
    return this.http.post<RespuestaAccionUsuario>(
      `${this.apiUrl}/${id}/habilitar`,
      {},
    );
  }
}
