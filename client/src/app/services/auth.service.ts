import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { RespuestaAuth, Usuario } from '../models/usuario.interface';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl;
  private readonly apiUrl = `${this.baseUrl}/auth`;
  private readonly storageKey = 'usuario_sesion';

  // signal reactivo con los datos del usuario logueado actualmente
  readonly usuarioActual = signal<Usuario | null>(this.recuperarDeStorage());

  // envia el formdata con los datos y la imagen al endpoint POST /auth/registro
  registrar(datosFormulario: FormData): Observable<RespuestaAuth> {
    return this.http.post<RespuestaAuth>(
      `${this.apiUrl}/registro`,
      datosFormulario,
    );
  }

  // envia identificador (correo o usuario) y password al endpoint POST /auth/login
  login(identificador: string, password: string): Observable<RespuestaAuth> {
    return this.http
      .post<RespuestaAuth>(`${this.apiUrl}/login`, {
        identificador,
        password,
      })
      .pipe(
        // si el login sale bien (200 OK), guardamos al usuario en el signal y en localstorage
        tap((respuesta) => {
          this.guardarSesion(respuesta.usuario);
        }),
      );
  }

  // limpia los datos del usuario al salir
  cerrarSesion(): void {
    this.usuarioActual.set(null);
    localStorage.removeItem(this.storageKey);
  }

  // devuelve la url completa de la foto (compatible con cloudinary y con carpeta local)
  obtenerUrlImagen(fotoPerfilUrl?: string): string {
    if (!fotoPerfilUrl) {
      return '';
    }
    if (
      fotoPerfilUrl.startsWith('http://') ||
      fotoPerfilUrl.startsWith('https://')
    ) {
      return fotoPerfilUrl;
    }
    return `${this.baseUrl}${fotoPerfilUrl}`;
  }

  private guardarSesion(usuario: Usuario): void {
    this.usuarioActual.set(usuario);
    localStorage.setItem(this.storageKey, JSON.stringify(usuario));
  }

  private recuperarDeStorage(): Usuario | null {
    const guardado = localStorage.getItem(this.storageKey);
    if (!guardado) {
      return null;
    }
    try {
      return JSON.parse(guardado) as Usuario;
    } catch {
      localStorage.removeItem(this.storageKey);
      return null;
    }
  }
}
