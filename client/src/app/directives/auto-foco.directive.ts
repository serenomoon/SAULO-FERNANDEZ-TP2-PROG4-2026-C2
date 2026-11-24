import {
  AfterViewInit,
  Directive,
  ElementRef,
  inject,
  input,
} from '@angular/core';

@Directive({
  selector: '[appAutoFocus]',
  standalone: true,
})
export class AutoFocusDirective implements AfterViewInit {
  private readonly el = inject(ElementRef<HTMLElement>);
  readonly appAutoFocus = input<boolean>(true);

  ngAfterViewInit(): void {
    if (this.appAutoFocus()) {
      setTimeout(() => {
        this.el.nativeElement.focus();
      }, 0);
    }
  }
}
