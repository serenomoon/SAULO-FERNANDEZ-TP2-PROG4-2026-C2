import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const token = authService.obtenerToken();

  const peticionConToken = token
    ? req.clone({
        setHeaders: {
          Authorization: `Bearer ${token}`,
        },
      })
    : req;

  return next(peticionConToken).pipe(
    catchError((error: HttpErrorResponse) => {
      const esRutaAuthPublica =
        req.url.includes('/auth/login') ||
        req.url.includes('/auth/registro') ||
        req.url.includes('/auth/autorizar');

      if (error.status === 401 && !esRutaAuthPublica) {
        authService.cerrarSesion();
        void router.navigate(['/login']);
      }

      return throwError(() => error);
    }),
  );
};
