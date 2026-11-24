import {
  Component,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Publicacion } from '../../models/publicacion.interface';
import { AuthService } from '../../services/auth.service';
import { TiempoRelativoPipe } from '../../pipes/tiempo-relativo.pipe';
import { TruncarTextoPipe } from '../../pipes/truncar-texto.pipe';
import { ImagenFallbackDirective } from '../../directives/imagen-fallback.directive';
import { ResaltarAdminDirective } from '../../directives/resaltar-admin.directive';

@Component({
  selector: 'app-publicacion-card',
  standalone: true,
  imports: [
    DatePipe,
    RouterLink,
    TiempoRelativoPipe,
    TruncarTextoPipe,
    ImagenFallbackDirective,
    ResaltarAdminDirective,
  ],
  templateUrl: './publicacion-card.html',
  styleUrl: './publicacion-card.scss',
})
export class PublicacionCardComponent {
  readonly authService = inject(AuthService);

  readonly publicacion = input.required<Publicacion>();
  readonly usuarioActualId = input<string | null>(null);
  readonly procesandoLike = input<boolean>(false);
  readonly mostrarComentarios = input<boolean>(false);

  readonly toggleLike = output<Publicacion>();
  readonly eliminar = output<string>();

  readonly confirmandoEliminacion = signal(false);

  readonly dioMeGusta = computed(() => {
    const uid = this.usuarioActualId();
    if (!uid) {
      return false;
    }
    return this.publicacion().likes.includes(uid);
  });

  readonly esPropia = computed(() => {
    const uid = this.usuarioActualId();
    if (!uid) {
      return false;
    }
    return this.publicacion().usuario?._id === uid;
  });

  readonly esAdmin = computed(
    () => this.authService.usuarioActual()?.perfil === 'administrador',
  );

  readonly puedeEliminar = computed(() => this.esPropia() || this.esAdmin());

  alClickearMeGusta(): void {
    if (this.procesandoLike()) {
      return;
    }
    this.toggleLike.emit(this.publicacion());
  }

  pedirConfirmacionEliminar(): void {
    this.confirmandoEliminacion.set(true);
  }

  cancelarEliminar(): void {
    this.confirmandoEliminacion.set(false);
  }

  confirmarEliminar(): void {
    this.confirmandoEliminacion.set(false);
    this.eliminar.emit(this.publicacion()._id);
  }
}
