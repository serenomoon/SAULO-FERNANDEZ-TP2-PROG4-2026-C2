import { Component, OnInit, inject } from '@angular/core';
import { Router } from '@angular/router';
import { delay } from 'rxjs';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-cargando',
  standalone: true,
  imports: [],
  templateUrl: './cargando.html',
  styleUrl: './cargando.scss',
})
export class CargandoComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  ngOnInit(): void {
    this.authService
      .autorizarSesion()
      .pipe(delay(600))
      .subscribe((esValido) => {
        if (esValido) {
          void this.router.navigate(['/publicaciones']);
        } else {
          void this.router.navigate(['/login']);
        }
      });
  }
}
