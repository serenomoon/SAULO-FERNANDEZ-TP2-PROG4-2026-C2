import { Injectable, signal } from '@angular/core';

export type TipoModal = 'exito' | 'error' | 'info';

export interface EstadoModal {
  visible: boolean;
  titulo: string;
  mensaje: string;
  tipo: TipoModal;
}

@Injectable({
  providedIn: 'root',
})
export class ModalService {
  // usamos un signal para manejar el estado reactivo del modal en toda la app
  readonly estado = signal<EstadoModal>({
    visible: false,
    titulo: '',
    mensaje: '',
    tipo: 'info',
  });

  // abre el modal con el titulo, mensaje y estilo indicados
  mostrar(titulo: string, mensaje: string, tipo: TipoModal = 'info'): void {
    this.estado.set({
      visible: true,
      titulo,
      mensaje,
      tipo,
    });
  }

  // cierra el modal actual
  cerrar(): void {
    this.estado.update((actual) => ({
      ...actual,
      visible: false,
    }));
  }
}

