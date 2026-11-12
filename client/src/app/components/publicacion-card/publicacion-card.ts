import { Component, computed, inject, input, output, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Publicacion } from '../../models/publicacion.interface';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-publicacion-card',
  standalone: true,
  imports: [DatePipe],
  templateUrl: './publicacion-card.html',
  styleUrl: './publicacion-card.scss',
})
export class PublicacionCardComponent {
  readonly authService = inject(AuthService);

  // recibimos la publicacion y el id del usuario actual desde el componente padre
  readonly publicacion = input.required<Publicacion>();
  readonly usuarioActualId = input<string | null>(null);

  // eventos que emitimos hacia el componente padre
  readonly toggleLike = output<Publicacion>();
  readonly eliminar = output<string>();

  // estado local para pedir confirmacion antes de eliminar (sin usar confirm() nativo)
  readonly confirmandoEliminacion = signal(false);

  // calculamos si el usuario logueado ya le dio me gusta a esta publicacion
  readonly dioMeGusta = computed(() => {
    const uid = this.usuarioActualId();
    if (!uid) {
      return false;
    }
    return this.publicacion().likes.includes(uid);
  });

  // calculamos si la publicacion pertenece al usuario logueado (para mostrar boton eliminar)
  readonly esPropia = computed(() => {
    const uid = this.usuarioActualId();
    if (!uid) {
      return false;
    }
    return this.publicacion().usuario?._id === uid;
  });

  alClickearMeGusta(): void {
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

