import { Directive, input } from '@angular/core';

@Directive({
  selector: 'img[appImagenFallback]',
  standalone: true,
  host: {
    '(error)': 'alFallarCarga($event)',
  },
})
export class ImagenFallbackDirective {
  readonly appImagenFallback = input<string>('logo.png');

  alFallarCarga(event: Event): void {
    const img = event.target as HTMLImageElement | null;
    if (!img) {
      return;
    }

    const fallback = this.appImagenFallback() || 'logo.png';
    if (!img.dataset['fallbackAplicado']) {
      img.dataset['fallbackAplicado'] = 'true';
      img.src = fallback;
    }
  }
}
