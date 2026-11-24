import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'truncarTexto',
  standalone: true,
})
export class TruncarTextoPipe implements PipeTransform {
  transform(valor?: string | null, limite: number = 140): string {
    if (!valor) {
      return '';
    }

    const texto = valor.trim();
    if (texto.length <= limite) {
      return texto;
    }

    return `${texto.slice(0, limite).trimEnd()}...`;
  }
}
