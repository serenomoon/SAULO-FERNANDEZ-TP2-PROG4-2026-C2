import { Injectable, signal } from '@angular/core';

export type TipoModal = 'exito' | 'error' | 'info';

export interface EstadoModal {
  visible: boolean;
  titulo: string;
  mensaje: string;
  tipo: TipoModal;
  esConfirmacion?: boolean;
  textoConfirmar?: string;
  textoCancelar?: string;
  accionConfirmar?: (() => void) | null;
}

@Injectable({
  providedIn: 'root',
})
export class ModalService {
  readonly estado = signal<EstadoModal>({
    visible: false,
    titulo: '',
    mensaje: '',
    tipo: 'info',
    esConfirmacion: false,
    accionConfirmar: null,
  });

  mostrar(titulo: string, mensaje: string, tipo: TipoModal = 'info'): void {
    this.estado.set({
      visible: true,
      titulo,
      mensaje,
      tipo,
      esConfirmacion: false,
      accionConfirmar: null,
    });
  }

  confirmar(
    titulo: string,
    mensaje: string,
    accionConfirmar: () => void,
    textoConfirmar: string = 'Sí, extender sesión',
    textoCancelar: string = 'No',
  ): void {
    this.estado.set({
      visible: true,
      titulo,
      mensaje,
      tipo: 'info',
      esConfirmacion: true,
      textoConfirmar,
      textoCancelar,
      accionConfirmar,
    });
  }

  aceptarConfirmacion(): void {
    const callback = this.estado().accionConfirmar;
    this.cerrar();
    if (callback) {
      callback();
    }
  }

  cerrar(): void {
    this.estado.update((actual) => ({
      ...actual,
      visible: false,
      esConfirmacion: false,
      accionConfirmar: null,
    }));
  }
}
