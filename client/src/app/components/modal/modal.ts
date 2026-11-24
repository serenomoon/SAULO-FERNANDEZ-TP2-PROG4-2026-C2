import { Component, inject } from '@angular/core';
import { ModalService } from '../../services/modal.service';

@Component({
  selector: 'app-modal',
  standalone: true,
  imports: [],
  templateUrl: './modal.html',
  styleUrl: './modal.scss',
})
export class ModalComponent {
  readonly modalService = inject(ModalService);

  confirmar(): void {
    this.modalService.aceptarConfirmacion();
  }

  cerrar(): void {
    this.modalService.cerrar();
  }
}
