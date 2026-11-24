import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface EstadisticaPublicacionesUsuario {
  desde: string;
  hasta: string;
  total: number;
  datos: Array<{
    usuarioId: string;
    nombreUsuario: string;
    nombreCompleto: string;
    cantidad: number;
  }>;
}

export interface EstadisticaComentariosTiempo {
  desde: string;
  hasta: string;
  total: number;
  datos: Array<{
    fecha: string;
    cantidad: number;
  }>;
}

export interface EstadisticaComentariosPublicacion {
  desde: string;
  hasta: string;
  total: number;
  datos: Array<{
    publicacionId: string;
    titulo: string;
    cantidad: number;
  }>;
}

@Injectable({
  providedIn: 'root',
})
export class EstadisticasService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/estadisticas`;

  private armarParams(desde: string, hasta: string): HttpParams {
    let params = new HttpParams();
    if (desde) {
      params = params.set('desde', desde);
    }
    if (hasta) {
      params = params.set('hasta', hasta);
    }
    return params;
  }

  publicacionesPorUsuario(
    desde: string,
    hasta: string,
  ): Observable<EstadisticaPublicacionesUsuario> {
    return this.http.get<EstadisticaPublicacionesUsuario>(
      `${this.apiUrl}/publicaciones-por-usuario`,
      { params: this.armarParams(desde, hasta) },
    );
  }

  comentariosPorTiempo(
    desde: string,
    hasta: string,
  ): Observable<EstadisticaComentariosTiempo> {
    return this.http.get<EstadisticaComentariosTiempo>(
      `${this.apiUrl}/comentarios-por-tiempo`,
      { params: this.armarParams(desde, hasta) },
    );
  }

  comentariosPorPublicacion(
    desde: string,
    hasta: string,
  ): Observable<EstadisticaComentariosPublicacion> {
    return this.http.get<EstadisticaComentariosPublicacion>(
      `${this.apiUrl}/comentarios-por-publicacion`,
      { params: this.armarParams(desde, hasta) },
    );
  }
}
