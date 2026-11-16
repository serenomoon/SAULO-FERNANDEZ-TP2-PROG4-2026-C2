import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { PublicacionesService } from '../../services/publicaciones.service';
import { ModalService } from '../../services/modal.service';
import { Publicacion } from '../../models/publicacion.interface';
import { PublicacionCardComponent } from '../../components/publicacion-card/publicacion-card';

@Component({
  selector: 'app-mi-perfil',
  standalone: true,
  imports: [RouterLink, DatePipe, PublicacionCardComponent],
  templateUrl: './mi-perfil.html',
  styleUrl: './mi-perfil.scss',
})
export class MiPerfilComponent implements OnInit {
  readonly authService = inject(AuthService);
  private readonly publicacionesService = inject(PublicacionesService);
  private readonly modalService = inject(ModalService);

  // guardamos las ultimas 3 publicaciones del usuario logueado junto con sus comentarios
  readonly ultimasPublicaciones = signal<Publicacion[]>([]);
  readonly cargandoPublicaciones = signal(false);
  readonly likesEnCurso = signal<Record<string, boolean>>({});

  ngOnInit(): void {
    this.cargarMisUltimasPublicaciones();
  }

  cargarMisUltimasPublicaciones(): void {
    const usuario = this.authService.usuarioActual();
    if (!usuario) {
      return;
    }

    this.cargandoPublicaciones.set(true);
    this.publicacionesService
      .listar({
        usuarioId: usuario._id,
        ordenarPor: 'fecha',
        offset: 0,
        limit: 3,
      })
      .subscribe({
        next: (respuesta) => {
          this.ultimasPublicaciones.set(respuesta.publicaciones);
          this.cargandoPublicaciones.set(false);
        },
        error: () => {
          this.cargandoPublicaciones.set(false);
        },
      });
  }

  alternarMeGusta(publicacion: Publicacion): void {
    const usuario = this.authService.usuarioActual();
    if (!usuario) {
      return;
    }

    if (this.likesEnCurso()[publicacion._id]) {
      return;
    }

    this.likesEnCurso.update((mapa) => ({ ...mapa, [publicacion._id]: true }));

    const yaDioLike = publicacion.likes.includes(usuario._id);
    const peticion$ = yaDioLike
      ? this.publicacionesService.quitarMeGusta(publicacion._id, usuario._id)
      : this.publicacionesService.darMeGusta(publicacion._id, usuario._id);

    peticion$.subscribe({
      next: (respuesta) => {
        this.likesEnCurso.update((mapa) => ({
          ...mapa,
          [publicacion._id]: false,
        }));
        this.ultimasPublicaciones.update((lista) =>
          lista.map((item) =>
            item._id === publicacion._id ? respuesta.publicacion : item,
          ),
        );
      },
      error: (err) => {
        this.likesEnCurso.update((mapa) => ({
          ...mapa,
          [publicacion._id]: false,
        }));
        const msg = err.error?.message || 'No se pudo actualizar el Me gusta.';
        this.modalService.mostrar('Aviso', msg, 'error');
      },
    });
  }

  eliminarPublicacion(publicacionId: string): void {
    const usuario = this.authService.usuarioActual();
    if (!usuario) {
      return;
    }

    this.publicacionesService.eliminar(publicacionId, usuario._id).subscribe({
      next: () => {
        this.cargarMisUltimasPublicaciones();
        this.modalService.mostrar(
          'Publicación eliminada',
          'Tu publicación fue dada de baja correctamente.',
          'info',
        );
      },
      error: (err) => {
        const msg = err.error?.message || 'No se pudo eliminar la publicación.';
        this.modalService.mostrar('Error', msg, 'error');
      },
    });
  }
}
