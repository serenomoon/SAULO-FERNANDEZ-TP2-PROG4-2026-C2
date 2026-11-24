import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'tiempoRelativo',
  standalone: true,
})
export class TiempoRelativoPipe implements PipeTransform {
  transform(valor?: string | Date | null): string {
    if (!valor) {
      return '';
    }

    const fecha = valor instanceof Date ? valor : new Date(valor);
    if (Number.isNaN(fecha.getTime())) {
      return '';
    }

    const diffSeg = Math.floor((Date.now() - fecha.getTime()) / 1000);
    if (diffSeg < 60) {
      return 'hace unos segundos';
    }

    const diffMin = Math.floor(diffSeg / 60);
    if (diffMin < 60) {
      return diffMin === 1 ? 'hace 1 minuto' : `hace ${diffMin} minutos`;
    }

    const diffHoras = Math.floor(diffMin / 60);
    if (diffHoras < 24) {
      return diffHoras === 1 ? 'hace 1 hora' : `hace ${diffHoras} horas`;
    }

    const diffDias = Math.floor(diffHoras / 24);
    if (diffDias < 30) {
      return diffDias === 1 ? 'hace 1 día' : `hace ${diffDias} días`;
    }

    const dia = String(fecha.getDate()).padStart(2, '0');
    const mes = String(fecha.getMonth() + 1).padStart(2, '0');
    return `${dia}/${mes}/${fecha.getFullYear()}`;
  }
}
