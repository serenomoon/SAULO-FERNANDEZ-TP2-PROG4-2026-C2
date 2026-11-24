import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'rolEtiqueta',
  standalone: true,
})
export class RolEtiquetaPipe implements PipeTransform {
  transform(perfil?: string | null): string {
    if (!perfil) {
      return 'Usuario';
    }
    return perfil.toLowerCase() === 'administrador'
      ? 'Administrador'
      : 'Usuario';
  }
}
