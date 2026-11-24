import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { ModalService } from '../services/modal.service';

export const adminGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const modalService = inject(ModalService);
  const router = inject(Router);

  const usuario = authService.usuarioActual();
  const token = authService.obtenerToken();

  if (!usuario || !token) {
    return router.createUrlTree(['/login']);
  }

  if (usuario.perfil !== 'administrador') {
    modalService.mostrar(
      'Acceso restringido',
      'Esta sección es exclusiva para usuarios con perfil administrador.',
      'info',
    );
    return router.createUrlTree(['/publicaciones']);
  }

  return true;
};
