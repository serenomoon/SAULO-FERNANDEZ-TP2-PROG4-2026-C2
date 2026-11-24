import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, catchError, map, of, tap } from 'rxjs';
import {
  RespuestaAuth,
  RespuestaAutorizar,
  RespuestaRefrescar,
  Usuario,
} from '../models/usuario.interface';
import { ModalService } from './modal.service';
import { environment } from '../../environments/environment';

const TIEMPO_AVISO_ANTES_EXPIRAR_MS = 5 * 60 * 1000;
const TIEMPO_AVISO_MS = 10 * 60 * 1000;
const TIEMPO_EXPIRACION_MS = 15 * 60 * 1000;

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly modalService = inject(ModalService);
  private readonly router = inject(Router);

  private readonly baseUrl = environment.apiUrl;
  private readonly apiUrl = `${this.baseUrl}/auth`;
  private readonly storageKey = 'usuario';
  private readonly tokenKey = 'token';

  private timerAvisoId: ReturnType<typeof setTimeout> | null = null;
  private timerExpiracionId: ReturnType<typeof setTimeout> | null = null;
  private intervaloSegundosId: ReturnType<typeof setInterval> | null = null;

  readonly usuarioActual = signal<Usuario | null>(this.recuperarDeStorage());
  readonly tokenActual = signal<string | null>(this.recuperarTokenDeStorage());
  readonly cargandoSesionInicial = signal<boolean>(true);
  readonly segundosRestantes = signal<number>(0);

  readonly tiempoRestanteFormateado = computed(() => {
    const total = this.segundosRestantes();
    const min = Math.floor(total / 60);
    const seg = total % 60;
    return `${String(min).padStart(2, '0')}:${String(seg).padStart(2, '0')}`;
  });

  constructor() {
    localStorage.removeItem('token_jwt');
    localStorage.removeItem('usuario_sesion');

    const token = this.tokenActual();
    if (this.usuarioActual() && token) {
      this.iniciarContadorDesdeToken(token);
    }
  }

  registrar(datosFormulario: FormData): Observable<RespuestaAuth> {
    return this.http
      .post<RespuestaAuth>(`${this.apiUrl}/registro`, datosFormulario)
      .pipe(
        tap((respuesta) => {
          if (respuesta.token) {
            this.guardarSesion(respuesta.usuario, respuesta.token);
          }
        }),
      );
  }

  login(identificador: string, password: string): Observable<RespuestaAuth> {
    return this.http
      .post<RespuestaAuth>(`${this.apiUrl}/login`, {
        identificador,
        password,
      })
      .pipe(
        tap((respuesta) => {
          this.guardarSesion(respuesta.usuario, respuesta.token || '');
        }),
      );
  }

  autorizarSesion(): Observable<boolean> {
    const token = this.obtenerToken() || '';
    this.cargandoSesionInicial.set(true);

    return this.http
      .post<RespuestaAutorizar>(`${this.apiUrl}/autorizar`, { token })
      .pipe(
        tap((respuesta) => {
          if (respuesta?.usuario && token) {
            this.guardarSesion(respuesta.usuario, token);
          }
          this.cargandoSesionInicial.set(false);
        }),
        map(() => true),
        catchError(() => {
          this.limpiarEstadoSesion();
          this.cargandoSesionInicial.set(false);
          return of(false);
        }),
      );
  }

  refrescarSesion(): Observable<RespuestaRefrescar> {
    const token = this.obtenerToken();
    return this.http
      .post<RespuestaRefrescar>(`${this.apiUrl}/refrescar`, { token })
      .pipe(
        tap((respuesta) => {
          this.guardarSesion(respuesta.usuario, respuesta.token);
          this.modalService.mostrar(
            'Sesión extendida',
            'Tu sesión fue renovada por 15 minutos más.',
            'exito',
          );
        }),
      );
  }

  obtenerToken(): string | null {
    return this.tokenActual() || localStorage.getItem(this.tokenKey);
  }

  cerrarSesion(): void {
    this.limpiarEstadoSesion();
  }

  manejarErrorNoAutorizado(): void {
    const teniaSesion = Boolean(this.usuarioActual() || this.obtenerToken());
    this.limpiarEstadoSesion();
    if (teniaSesion) {
      this.modalService.mostrar(
        'Sesión expirada',
        'Tu sesión venció o no es válida. Iniciá sesión nuevamente.',
        'info',
      );
    }
    void this.router.navigate(['/login']);
  }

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

  private obtenerMsRestantesDeToken(token: string): number {
    try {
      const partes = token.split('.');
      if (partes.length !== 3) {
        return TIEMPO_EXPIRACION_MS;
      }
      const base64 = partes[1].replace(/-/g, '+').replace(/_/g, '/');
      const payload = JSON.parse(atob(base64)) as { exp?: number };
      if (!payload.exp) {
        return TIEMPO_EXPIRACION_MS;
      }
      return Math.max(0, payload.exp * 1000 - Date.now());
    } catch {
      return TIEMPO_EXPIRACION_MS;
    }
  }

  private iniciarContadorDesdeToken(token: string): void {
    const expiracionMs = this.obtenerMsRestantesDeToken(token);
    if (expiracionMs <= 0) {
      this.limpiarEstadoSesion();
      return;
    }
    const avisoMs = Math.max(0, expiracionMs - TIEMPO_AVISO_ANTES_EXPIRAR_MS);
    this.iniciarContadorSesion(avisoMs, expiracionMs);
  }

  iniciarContadorSesion(
    avisoMs: number = TIEMPO_AVISO_MS,
    expiracionMs: number = TIEMPO_EXPIRACION_MS,
  ): void {
    this.detenerContadorSesion();
    this.segundosRestantes.set(Math.ceil(expiracionMs / 1000));

    this.intervaloSegundosId = setInterval(() => {
      this.segundosRestantes.update((s) => Math.max(0, s - 1));
    }, 1000);

    this.timerAvisoId = setTimeout(() => {
      if (!this.usuarioActual()) {
        return;
      }
      this.modalService.confirmar(
        'Quedan 5 minutos de sesión',
        'Tu sesión vencerá en 5 minutos. ¿Deseás extender tu sesión?',
        () => {
          this.refrescarSesion().subscribe({
            error: () => {
              this.manejarErrorNoAutorizado();
            },
          });
        },
        'Sí, extender sesión',
        'No',
      );
    }, avisoMs);

    this.timerExpiracionId = setTimeout(() => {
      if (this.usuarioActual()) {
        this.manejarErrorNoAutorizado();
      }
    }, expiracionMs);
  }

  detenerContadorSesion(): void {
    if (this.timerAvisoId) {
      clearTimeout(this.timerAvisoId);
      this.timerAvisoId = null;
    }
    if (this.timerExpiracionId) {
      clearTimeout(this.timerExpiracionId);
      this.timerExpiracionId = null;
    }
    if (this.intervaloSegundosId) {
      clearInterval(this.intervaloSegundosId);
      this.intervaloSegundosId = null;
    }
    this.segundosRestantes.set(0);
  }

  private guardarSesion(usuario: Usuario, token: string): void {
    this.usuarioActual.set(usuario);
    localStorage.setItem(this.storageKey, JSON.stringify(usuario));
    if (token) {
      this.tokenActual.set(token);
      localStorage.setItem(this.tokenKey, token);
      this.iniciarContadorDesdeToken(token);
    }
  }

  private limpiarEstadoSesion(): void {
    this.detenerContadorSesion();
    this.usuarioActual.set(null);
    this.tokenActual.set(null);
    localStorage.removeItem(this.storageKey);
    localStorage.removeItem('usuario_sesion');
    localStorage.removeItem(this.tokenKey);
    localStorage.removeItem('token_jwt');
  }

  private recuperarDeStorage(): Usuario | null {
    const guardado =
      localStorage.getItem(this.storageKey) ||
      localStorage.getItem('usuario_sesion');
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

  private recuperarTokenDeStorage(): string | null {
    return (
      localStorage.getItem(this.tokenKey) ||
      localStorage.getItem('token_jwt')
    );
  }
}
