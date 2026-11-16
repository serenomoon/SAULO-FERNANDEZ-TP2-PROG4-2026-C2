import {
  Component,
  OnDestroy,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { PublicacionesService } from '../../services/publicaciones.service';
import { ModalService } from '../../services/modal.service';
import { Publicacion } from '../../models/publicacion.interface';
import { PublicacionCardComponent } from '../../components/publicacion-card/publicacion-card';

@Component({
  selector: 'app-publicaciones',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, PublicacionCardComponent],
  templateUrl: './publicaciones.html',
  styleUrl: './publicaciones.scss',
})
export class PublicacionesComponent implements OnInit, OnDestroy {
  private readonly fb = inject(FormBuilder);
  readonly authService = inject(AuthService);
  private readonly publicacionesService = inject(PublicacionesService);
  private readonly modalService = inject(ModalService);

  // signals para el listado, ordenamiento y paginacion
  readonly publicaciones = signal<Publicacion[]>([]);
  readonly totalPublicaciones = signal(0);
  readonly ordenarPor = signal<'fecha' | 'likes'>('fecha');
  readonly offset = signal(0);
  readonly limit = 4; // mostramos de a 4 publicaciones por pagina

  readonly cargandoListado = signal(false);
  readonly publicando = signal(false);
  readonly archivoImagen = signal<File | null>(null);
  readonly vistaPreviaUrl = signal<string | null>(null);

  // mapa de publicaciones cuyo pedido de like esta en curso para bloquear doble clic
  readonly likesEnCurso = signal<Record<string, boolean>>({});

  // calculos reactivos para los botones de paginacion
  readonly paginaActual = computed(
    () => Math.floor(this.offset() / this.limit) + 1,
  );
  readonly totalPaginas = computed(() =>
    Math.max(1, Math.ceil(this.totalPublicaciones() / this.limit)),
  );
  readonly hayPaginaAnterior = computed(() => this.offset() > 0);
  readonly hayPaginaSiguiente = computed(
    () => this.offset() + this.limit < this.totalPublicaciones(),
  );

  // formulario reactivo para dar de alta una publicacion
  readonly formularioPublicacion = this.fb.nonNullable.group({
    titulo: ['', [Validators.required, Validators.maxLength(120)]],
    descripcion: ['', [Validators.required, Validators.maxLength(1000)]],
  });

  ngOnInit(): void {
    this.cargarPublicaciones();
  }

  ngOnDestroy(): void {
    // liberamos la object url de memoria al destruir el componente
    this.revocarVistaPrevia();
  }

  private revocarVistaPrevia(): void {
    const urlActual = this.vistaPreviaUrl();
    if (urlActual) {
      URL.revokeObjectURL(urlActual);
      this.vistaPreviaUrl.set(null);
    }
  }

  cargarPublicaciones(): void {
    this.cargandoListado.set(true);
    this.publicacionesService
      .listar({
        ordenarPor: this.ordenarPor(),
        offset: this.offset(),
        limit: this.limit,
      })
      .subscribe({
        next: (respuesta) => {
          this.publicaciones.set(respuesta.publicaciones);
          this.totalPublicaciones.set(respuesta.total);
          this.cargandoListado.set(false);
        },
        error: () => {
          this.cargandoListado.set(false);
          this.modalService.mostrar(
            'Error',
            'No se pudieron cargar las publicaciones.',
            'error',
          );
        },
      });
  }

  cambiarOrden(nuevoOrden: 'fecha' | 'likes'): void {
    if (this.ordenarPor() === nuevoOrden) {
      return;
    }
    this.ordenarPor.set(nuevoOrden);
    this.offset.set(0); // volvemos a la primera pagina al cambiar el orden
    this.cargarPublicaciones();
  }

  paginaAnterior(): void {
    if (!this.hayPaginaAnterior()) {
      return;
    }
    this.offset.update((actual) => Math.max(0, actual - this.limit));
    this.cargarPublicaciones();
  }

  paginaSiguiente(): void {
    if (!this.hayPaginaSiguiente()) {
      return;
    }
    this.offset.update((actual) => actual + this.limit);
    this.cargarPublicaciones();
  }

  alSeleccionarImagen(evento: Event): void {
    const input = evento.target as HTMLInputElement;
    const archivo = input.files?.[0] || null;

    this.revocarVistaPrevia();

    if (!archivo) {
      this.archivoImagen.set(null);
      return;
    }

    if (!archivo.type.startsWith('image/')) {
      this.modalService.mostrar(
        'Archivo inválido',
        'Seleccioná una imagen válida (.jpg, .png, .webp).',
        'error',
      );
      input.value = '';
      this.archivoImagen.set(null);
      return;
    }

    this.archivoImagen.set(archivo);
    this.vistaPreviaUrl.set(URL.createObjectURL(archivo));
  }

  quitarImagenSeleccionada(): void {
    this.revocarVistaPrevia();
    this.archivoImagen.set(null);
  }

  crearPublicacion(): void {
    const usuario = this.authService.usuarioActual();
    if (!usuario) {
      this.modalService.mostrar(
        'Iniciá sesión',
        'Debés iniciar sesión para crear una publicación.',
        'error',
      );
      return;
    }

    if (this.formularioPublicacion.invalid) {
      this.formularioPublicacion.markAllAsTouched();
      this.modalService.mostrar(
        'Campos incompletos',
        'Completá el título y el mensaje de tu publicación.',
        'error',
      );
      return;
    }

    const { titulo, descripcion } = this.formularioPublicacion.getRawValue();
    const formData = new FormData();
    formData.append('titulo', titulo.trim());
    formData.append('descripcion', descripcion.trim());
    formData.append('usuarioId', usuario._id);

    if (this.archivoImagen()) {
      formData.append('imagen', this.archivoImagen() as File);
    }

    this.publicando.set(true);

    this.publicacionesService.crear(formData).subscribe({
      next: () => {
        this.publicando.set(false);
        this.formularioPublicacion.reset();
        this.quitarImagenSeleccionada();
        this.offset.set(0);
        this.cargarPublicaciones();
        this.modalService.mostrar(
          '¡Publicado!',
          'Tu publicación ya está visible en el muro.',
          'exito',
        );
      },
      error: (err) => {
        this.publicando.set(false);
        const msg = err.error?.message || 'No se pudo crear la publicación.';
        this.modalService.mostrar('Error al publicar', msg, 'error');
      },
    });
  }

  alternarMeGusta(publicacion: Publicacion): void {
    const usuario = this.authService.usuarioActual();
    if (!usuario) {
      this.modalService.mostrar(
        'Iniciá sesión',
        'Debés estar logueado para dar Me gusta.',
        'info',
      );
      return;
    }

    // si ya hay una solicitud de like en curso para esta publicacion, ignoramos el clic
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
        // si estamos ordenando por likes, recargamos para reflejar el nuevo orden
        if (this.ordenarPor() === 'likes') {
          this.cargarPublicaciones();
        } else {
          this.publicaciones.update((lista) =>
            lista.map((item) =>
              item._id === publicacion._id ? respuesta.publicacion : item,
            ),
          );
        }
      },
      error: (err) => {
        this.likesEnCurso.update((mapa) => ({
          ...mapa,
          [publicacion._id]: false,
        }));
        const msg = err.error?.message || 'No se pudo procesar tu reacción.';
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
        // si borramos el ultimo item de una pagina > 1, retrocedemos una pagina
        if (this.publicaciones().length === 1 && this.offset() > 0) {
          this.offset.update((actual) => Math.max(0, actual - this.limit));
        }
        this.cargarPublicaciones();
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
