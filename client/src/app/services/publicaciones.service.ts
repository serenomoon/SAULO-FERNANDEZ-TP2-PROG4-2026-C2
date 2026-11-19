import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  Publicacion,
  RespuestaListadoPublicaciones,
} from '../models/publicacion.interface';

@Injectable({
  providedIn: 'root',
})
export class PublicacionesService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/publicaciones`;

  listar(opciones: {
    ordenarPor?: 'fecha' | 'likes';
    usuarioId?: string;
    offset?: number;
    limit?: number;
  }): Observable<RespuestaListadoPublicaciones> {
    let params = new HttpParams();

    if (opciones.ordenarPor) {
      params = params.set('ordenarPor', opciones.ordenarPor);
    }
    if (opciones.usuarioId) {
      params = params.set('usuarioId', opciones.usuarioId);
    }
    if (opciones.offset !== undefined) {
      params = params.set('offset', String(opciones.offset));
    }
    if (opciones.limit !== undefined) {
      params = params.set('limit', String(opciones.limit));
    }

    return this.http.get<RespuestaListadoPublicaciones>(this.apiUrl, {
      params,
    });
  }

  crear(formData: FormData): Observable<{
    mensaje: string;
    publicacion: Publicacion;
  }> {
    return this.http.post<{ mensaje: string; publicacion: Publicacion }>(
      this.apiUrl,
      formData,
    );
  }

  eliminar(
    publicacionId: string,
    usuarioId: string,
  ): Observable<{ mensaje: string }> {
    const params = new HttpParams().set('usuarioId', usuarioId);
    return this.http.delete<{ mensaje: string }>(
      `${this.apiUrl}/${publicacionId}`,
      { params },
    );
  }

  darMeGusta(
    publicacionId: string,
    usuarioId: string,
  ): Observable<{ mensaje: string; publicacion: Publicacion }> {
    return this.http.post<{ mensaje: string; publicacion: Publicacion }>(
      `${this.apiUrl}/${publicacionId}/like`,
      { usuarioId },
    );
  }

  quitarMeGusta(
    publicacionId: string,
    usuarioId: string,
  ): Observable<{ mensaje: string; publicacion: Publicacion }> {
    const params = new HttpParams().set('usuarioId', usuarioId);
    return this.http.delete<{ mensaje: string; publicacion: Publicacion }>(
      `${this.apiUrl}/${publicacionId}/like`,
      { params },
    );
  }
}
