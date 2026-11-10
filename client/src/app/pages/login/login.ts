import { Component, inject, signal } from '@angular/core';
import {
  FormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { ModalService } from '../../services/modal.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrl: './login.scss',
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly modalService = inject(ModalService);
  private readonly router = inject(Router);

  readonly cargando = signal(false);

  // armamos el formulario reactivo con las validaciones que pide el sprint 1
  readonly formularioLogin = this.fb.nonNullable.group({
    identificador: ['', [Validators.required]],
    password: [
      '',
      [
        Validators.required,
        Validators.minLength(8),
        Validators.pattern(/^(?=.*[A-Z])(?=.*\d).+$/),
      ],
    ],
  });

  // metodo auxiliar para saber si un campo tiene error y ya fue tocado
  tieneError(campo: 'identificador' | 'password', error?: string): boolean {
    const control = this.formularioLogin.get(campo);
    if (!control || !control.touched) {
      return false;
    }
    return error ? control.hasError(error) : control.invalid;
  }

  enviarLogin(): void {
    // si intentan enviar vacio, marcamos todos como tocados para que salten los errores visuales
    if (this.formularioLogin.invalid) {
      this.formularioLogin.markAllAsTouched();
      this.modalService.mostrar(
        'Datos incompletos',
        'Por favor revisá los campos marcados antes de ingresar.',
        'error',
      );
      return;
    }

    const { identificador, password } = this.formularioLogin.getRawValue();
    this.cargando.set(true);

    this.authService.login(identificador, password).subscribe({
      next: (respuesta) => {
        this.cargando.set(false);
        this.modalService.mostrar(
          '¡Bienvenido!',
          `Hola @${respuesta.usuario.nombreUsuario}, iniciaste sesión con éxito.`,
          'exito',
        );
        this.router.navigate(['/publicaciones']);
      },
      error: (err) => {
        this.cargando.set(false);
        const mensajeServidor = Array.isArray(err.error?.message)
          ? err.error.message.join(', ')
          : err.error?.message || 'Credenciales incorrectas o error de conexión.';
        this.modalService.mostrar('Error al ingresar', mensajeServidor, 'error');
      },
    });
  }
}

