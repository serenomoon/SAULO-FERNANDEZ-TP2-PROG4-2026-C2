import { Directive, ElementRef, effect, inject, input } from '@angular/core';

@Directive({
  selector: '[appResaltarAdmin]',
  standalone: true,
})
export class ResaltarAdminDirective {
  private readonly el = inject(ElementRef<HTMLElement>);
  readonly appResaltarAdmin = input<boolean>(false);

  constructor() {
    effect(() => {
      const elemento = this.el.nativeElement;
      if (this.appResaltarAdmin()) {
        elemento.style.borderColor = '#d4af37';
        elemento.style.boxShadow = '0 0 12px rgba(212, 175, 55, 0.25)';
      } else {
        elemento.style.borderColor = '';
        elemento.style.boxShadow = '';
      }
    });
  }
}
