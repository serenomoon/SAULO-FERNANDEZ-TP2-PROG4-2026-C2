import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { ModalService } from '../../services/modal.service';
import { RolEtiquetaPipe } from '../../pipes/rol-etiqueta.pipe';
import { ResaltarAdminDirective } from '../../directives/resaltar-admin.directive';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, RolEtiquetaPipe, ResaltarAdminDirective],
  templateUrl: './navbar.html',
  styleUrl: './navbar.scss',
})
export class NavbarComponent {
  readonly authService = inject(AuthService);
  private readonly modalService = inject(ModalService);
  private readonly router = inject(Router);

  salir(): void {
    this.authService.cerrarSesion();
    this.modalService.mostrar(
      'Sesión cerrada',
      'Cerraste tu sesión correctamente.',
      'info',
    );
    void this.router.navigate(['/login']);
  }
}
