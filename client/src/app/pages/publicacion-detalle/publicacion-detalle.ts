import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { PublicacionesService } from '../../services/publicaciones.service';
import { ModalService } from '../../services/modal.service';
import { TiempoRelativoPipe } from '../../pipes/tiempo-relativo.pipe';
import { ImagenFallbackDirective } from '../../directives/imagen-fallback.directive';
import { AutoFocusDirective } from '../../directives/auto-foco.directive';
import {
  ComentarioPublicacion,
  Publicacion,
} from '../../models/publicacion.interface';

@Component({
  selector: 'app-publicacion-detalle',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    DatePipe,
    TiempoRelativoPipe,
    ImagenFallbackDirective,
    AutoFocusDirective,
  ],
  templateUrl: './publicacion-detalle.html',
  styleUrl: './publicacion-detalle.scss',
})
export class PublicacionDetalleComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);
  readonly authService = inject(AuthService);
  private readonly publicacionesService = inject(PublicacionesService);
  private readonly modalService = inject(ModalService);

  readonly publicacion = signal<Publicacion | null>(null);
  readonly cargandoPublicacion = signal(true);
  readonly procesandoLike = signal(false);
  readonly eliminandoPublicacion = signal(false);

  readonly comentarios = signal<ComentarioPublicacion[]>([]);
  readonly totalComentarios = signal(0);
  readonly hayMasComentarios = signal(false);
  readonly cargandoComentarios = signal(false);
  readonly enviandoComentario = signal(false);
  readonly limitComentarios = 3;

  readonly editandoComentarioId = signal<string | null>(null);
  readonly guardandoEdicion = signal(false);

  readonly formularioComentario = this.fb.nonNullable.group({
    mensaje: ['', [Validators.required, Validators.maxLength(500)]],
  });

  readonly formularioEdicion = this.fb.nonNullable.group({
    mensaje: ['', [Validators.required, Validators.maxLength(500)]],
  });

  readonly dioMeGusta = computed(() => {
    const pub = this.publicacion();
    const uid = this.authService.usuarioActual()?._id;
    if (!pub || !uid) {
      return false;
    }
    return pub.likes.includes(uid);
  });

  readonly puedeEliminarPublicacion = computed(() => {
    const pub = this.publicacion();
    const usuario = this.authService.usuarioActual();
    if (!pub || !usuario) {
      return false;
    }
    return (
      pub.usuario?._id === usuario._id || usuario.perfil === 'administrador'
    );
  });

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      void this.router.navigate(['/publicaciones']);
      return;
    }
    this.cargarDetalle(id);
    this.cargarComentarios(id, true);
  }

  cargarDetalle(id: string): void {
    this.cargandoPublicacion.set(true);
    this.publicacionesService.obtenerPorId(id).subscribe({
      next: (pub) => {
        this.publicacion.set(pub);
        this.cargandoPublicacion.set(false);
      },
      error: () => {
        this.cargandoPublicacion.set(false);
        this.modalService.mostrar(
          'Publicación no encontrada',
          'La publicación solicitada no existe o fue eliminada.',
          'error',
        );
        void this.router.navigate(['/publicaciones']);
      },
    });
  }

  cargarComentarios(id: string, reiniciar: boolean = false): void {
    const offsetActual = reiniciar ? 0 : this.comentarios().length;
    this.cargandoComentarios.set(true);

    this.publicacionesService
      .listarComentarios(id, offsetActual, this.limitComentarios)
      .subscribe({
        next: (respuesta) => {
          if (reiniciar) {
            this.comentarios.set(respuesta.comentarios);
          } else {
            this.comentarios.update((actuales) => [
              ...actuales,
              ...respuesta.comentarios,
            ]);
          }
          this.totalComentarios.set(respuesta.total);
          this.hayMasComentarios.set(respuesta.hayMas);
          this.cargandoComentarios.set(false);
        },
        error: () => {
          this.cargandoComentarios.set(false);
        },
      });
  }

  cargarMasComentarios(): void {
    const pub = this.publicacion();
    if (!pub || !this.hayMasComentarios() || this.cargandoComentarios()) {
      return;
    }
    this.cargarComentarios(pub._id, false);
  }

  enviarComentario(): void {
    const pub = this.publicacion();
    const usuario = this.authService.usuarioActual();

    if (!pub || !usuario) {
      this.modalService.mostrar(
        'Iniciá sesión',
        'Debés iniciar sesión para comentar.',
        'info',
      );
      return;
    }

    if (this.formularioComentario.invalid) {
      this.formularioComentario.markAllAsTouched();
      return;
    }

    const { mensaje } = this.formularioComentario.getRawValue();
    this.enviandoComentario.set(true);

    this.publicacionesService
      .agregarComentario(pub._id, mensaje.trim(), usuario._id)
      .subscribe({
        next: (respuesta) => {
          this.enviandoComentario.set(false);
          this.formularioComentario.reset();
          this.comentarios.update((actuales) => [
            respuesta.comentario,
            ...actuales,
          ]);
          this.totalComentarios.update((t) => t + 1);
        },
        error: (err) => {
          this.enviandoComentario.set(false);
          const msg = err.error?.message || 'No se pudo publicar el comentario.';
          this.modalService.mostrar('Error', msg, 'error');
        },
      });
  }

  esAutorComentario(comentario: ComentarioPublicacion): boolean {
    const uid = this.authService.usuarioActual()?._id;
    if (!uid) {
      return false;
    }
    return comentario.usuario?._id === uid;
  }

  iniciarEdicion(comentario: ComentarioPublicacion): void {
    if (!comentario._id) {
      return;
    }
    this.editandoComentarioId.set(comentario._id);
    this.formularioEdicion.setValue({ mensaje: comentario.mensaje });
  }

  cancelarEdicion(): void {
    this.editandoComentarioId.set(null);
    this.formularioEdicion.reset();
  }

  guardarEdicion(comentario: ComentarioPublicacion): void {
    const pub = this.publicacion();
    const usuario = this.authService.usuarioActual();
    if (!pub || !usuario || !comentario._id) {
      return;
    }

    if (this.formularioEdicion.invalid) {
      return;
    }

    const { mensaje } = this.formularioEdicion.getRawValue();
    this.guardandoEdicion.set(true);

    this.publicacionesService
      .editarComentario(pub._id, comentario._id, mensaje.trim(), usuario._id)
      .subscribe({
        next: (respuesta) => {
          this.guardandoEdicion.set(false);
          this.editandoComentarioId.set(null);
          this.comentarios.update((lista) =>
            lista.map((c) =>
              c._id === comentario._id ? respuesta.comentario : c,
            ),
          );
        },
        error: (err) => {
          this.guardandoEdicion.set(false);
          const msg = err.error?.message || 'No se pudo editar el comentario.';
          this.modalService.mostrar('Error', msg, 'error');
        },
      });
  }

  alternarMeGusta(): void {
    const pub = this.publicacion();
    const usuario = this.authService.usuarioActual();
    if (!pub || !usuario || this.procesandoLike()) {
      return;
    }

    this.procesandoLike.set(true);
    const yaDioLike = pub.likes.includes(usuario._id);
    const peticion$ = yaDioLike
      ? this.publicacionesService.quitarMeGusta(pub._id, usuario._id)
      : this.publicacionesService.darMeGusta(pub._id, usuario._id);

    peticion$.subscribe({
      next: (respuesta) => {
        this.procesandoLike.set(false);
        this.publicacion.set(respuesta.publicacion);
      },
      error: (err) => {
        this.procesandoLike.set(false);
        const msg = err.error?.message || 'No se pudo procesar tu reacción.';
        this.modalService.mostrar('Aviso', msg, 'error');
      },
    });
  }

  solicitarBajaPublicacion(): void {
    const pub = this.publicacion();
    const usuario = this.authService.usuarioActual();
    if (!pub || !usuario || this.eliminandoPublicacion()) {
      return;
    }

    this.modalService.confirmar(
      'Dar de baja publicación',
      'Esta publicación y sus comentarios dejarán de estar disponibles. ¿Confirmás la baja?',
      () => {
        this.eliminandoPublicacion.set(true);
        this.publicacionesService
          .eliminar(pub._id, usuario._id)
          .subscribe({
            next: () => {
              this.eliminandoPublicacion.set(false);
              this.modalService.mostrar(
                'Publicación dada de baja',
                'La publicación fue eliminada correctamente.',
                'exito',
              );
              void this.router.navigate(['/publicaciones']);
            },
            error: (err) => {
              this.eliminandoPublicacion.set(false);
              const msg =
                err.error?.message || 'No se pudo dar de baja la publicación.';
              this.modalService.mostrar('Error', msg, 'error');
            },
          });
      },
      'Sí, dar de baja',
      'Cancelar',
    );
  }
}
