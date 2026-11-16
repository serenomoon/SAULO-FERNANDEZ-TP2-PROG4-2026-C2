import { Component, OnDestroy, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { ModalService } from '../../services/modal.service';

// validador personalizado a nivel formgroup para comprobar que ambas contrasenas sean iguales
const passwordsCoincidenValidator: ValidatorFn = (
  grupo: AbstractControl,
): ValidationErrors | null => {
  const pass = grupo.get('password')?.value;
  const repetir = grupo.get('repetirPassword')?.value;
  if (!pass || !repetir) {
    return null;
  }
  return pass === repetir ? null : { passwordsNoCoinciden: true };
};

@Component({
  selector: 'app-registro',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './registro.html',
  styleUrl: './registro.scss',
})
export class RegistroComponent implements OnDestroy {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly modalService = inject(ModalService);
  private readonly router = inject(Router);

  readonly cargando = signal(false);
  readonly archivoImagen = signal<File | null>(null);
  readonly vistaPreviaUrl = signal<string | null>(null);
  readonly archivoTocado = signal(false);

  // formulario reactivo de registro publico (el perfil queda fijo como 'usuario' en el backend)
  readonly formularioRegistro = this.fb.nonNullable.group(
    {
      nombre: ['', [Validators.required, Validators.minLength(2)]],
      apellido: ['', [Validators.required, Validators.minLength(2)]],
      correo: ['', [Validators.required, Validators.email]],
      nombreUsuario: ['', [Validators.required, Validators.minLength(3)]],
      password: [
        '',
        [
          Validators.required,
          Validators.minLength(8),
          Validators.pattern(/^(?=.*[A-Z])(?=.*\d).+$/),
        ],
      ],
      repetirPassword: ['', [Validators.required]],
      fechaNacimiento: ['', [Validators.required]],
      descripcionBreve: ['', [Validators.required, Validators.maxLength(250)]],
    },
    { validators: [passwordsCoincidenValidator] },
  );

  ngOnDestroy(): void {
    // liberamos la object url de memoria al destruir el componente
    this.revocarVistaPrevia();
  }

  private revocarVistaPrevia(): void {
    const urlActual = this.vistaPreviaUrl();
    if (urlActual) {
      URL.revokeObjectURL(urlActual);
      this.vistaPreviaUrl.set(null);
    }
  }

  // captura el archivo seleccionado en el input type="file"
  alSeleccionarArchivo(evento: Event): void {
    this.archivoTocado.set(true);
    const input = evento.target as HTMLInputElement;
    const archivo = input.files?.[0] || null;

    // antes de asignar o limpiar, revocamos cualquier vista previa anterior
    this.revocarVistaPrevia();

    if (!archivo) {
      this.archivoImagen.set(null);
      return;
    }

    if (!archivo.type.startsWith('image/')) {
      this.modalService.mostrar(
        'Archivo inválido',
        'Seleccioná un archivo de imagen válido (.jpg, .png, .webp).',
        'error',
      );
      input.value = '';
      this.archivoImagen.set(null);
      return;
    }

    this.archivoImagen.set(archivo);
    this.vistaPreviaUrl.set(URL.createObjectURL(archivo));
  }

  tieneError(campo: string, error?: string): boolean {
    const control = this.formularioRegistro.get(campo);
    if (!control || !control.touched) {
      return false;
    }
    return error ? control.hasError(error) : control.invalid;
  }

  get errorNoCoinciden(): boolean {
    const repetirControl = this.formularioRegistro.get('repetirPassword');
    return Boolean(
      repetirControl?.touched &&
        this.formularioRegistro.hasError('passwordsNoCoinciden'),
    );
  }

  enviarRegistro(): void {
    this.archivoTocado.set(true);

    if (this.formularioRegistro.invalid || !this.archivoImagen()) {
      this.formularioRegistro.markAllAsTouched();
      this.modalService.mostrar(
        'Formulario incompleto',
        'Revisá los campos marcados y asegurate de subir tu foto de perfil.',
        'error',
      );
      return;
    }

    const valores = this.formularioRegistro.getRawValue();
    const formData = new FormData();

    formData.append('nombre', valores.nombre.trim());
    formData.append('apellido', valores.apellido.trim());
    formData.append('correo', valores.correo.trim());
    formData.append('nombreUsuario', valores.nombreUsuario.trim());
    formData.append('password', valores.password);
    formData.append('fechaNacimiento', valores.fechaNacimiento);
    formData.append('descripcionBreve', valores.descripcionBreve.trim());
    formData.append('fotoPerfil', this.archivoImagen() as File);

    this.cargando.set(true);

    this.authService.registrar(formData).subscribe({
      next: () => {
        this.cargando.set(false);
        this.revocarVistaPrevia();
        this.modalService.mostrar(
          '¡Cuenta creada!',
          'Tu registro se completó con éxito. Ahora podés iniciar sesión.',
          'exito',
        );
        this.router.navigate(['/login']);
      },
      error: (err) => {
        this.cargando.set(false);
        const mensajeServidor = Array.isArray(err.error?.message)
          ? err.error.message.join(', ')
          : err.error?.message || 'No se pudo completar el registro.';
        this.modalService.mostrar('Error en el registro', mensajeServidor, 'error');
      },
    });
  }
}
