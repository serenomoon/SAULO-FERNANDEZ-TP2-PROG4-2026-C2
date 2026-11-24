import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { DatePipe } from '@angular/common';
import { AuthService } from '../../services/auth.service';
import { UsuariosService } from '../../services/usuarios.service';
import { ModalService } from '../../services/modal.service';
import { Usuario } from '../../models/usuario.interface';
import { RolEtiquetaPipe } from '../../pipes/rol-etiqueta.pipe';
import { TruncarTextoPipe } from '../../pipes/truncar-texto.pipe';
import { ResaltarAdminDirective } from '../../directives/resaltar-admin.directive';
import { ImagenFallbackDirective } from '../../directives/imagen-fallback.directive';
import { AutoFocusDirective } from '../../directives/auto-foco.directive';

function validarPasswordsCoinciden(
  control: AbstractControl,
): ValidationErrors | null {
  const pass = control.get('password')?.value;
  const repetir = control.get('repetirPassword')?.value;
  if (!pass || !repetir) {
    return null;
  }
  return pass === repetir ? null : { passwordsNoCoinciden: true };
}

@Component({
  selector: 'app-dashboard-usuarios',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    DatePipe,
    RolEtiquetaPipe,
    TruncarTextoPipe,
    ResaltarAdminDirective,
    ImagenFallbackDirective,
    AutoFocusDirective,
  ],
  templateUrl: './dashboard-usuarios.html',
  styleUrl: './dashboard-usuarios.scss',
})
export class DashboardUsuariosComponent implements OnInit, OnDestroy {
  private readonly fb = inject(FormBuilder);
  readonly authService = inject(AuthService);
  private readonly usuariosService = inject(UsuariosService);
  private readonly modalService = inject(ModalService);

  readonly usuarios = signal<Usuario[]>([]);
  readonly cargando = signal(false);
  readonly enviando = signal(false);
  readonly procesandoId = signal<string | null>(null);
  readonly fotoSeleccionada = signal<File | null>(null);
  readonly previsualizacionFoto = signal<string | null>(null);
  readonly errorFoto = signal<string | null>(null);

  readonly formularioUsuario = this.fb.nonNullable.group(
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
      perfil: ['usuario', [Validators.required]],
    },
    { validators: validarPasswordsCoinciden },
  );

  ngOnInit(): void {
    this.cargarUsuarios();
  }

  ngOnDestroy(): void {
    this.liberarPrevisualizacion();
  }

  cargarUsuarios(): void {
    this.cargando.set(true);
    this.usuariosService.listarUsuarios().subscribe({
      next: (resp) => {
        this.usuarios.set(resp.usuarios || []);
        this.cargando.set(false);
      },
      error: (err) => {
        this.cargando.set(false);
        const msg =
          err.error?.message || 'No se pudo obtener el listado de usuarios.';
        this.modalService.mostrar('Error', msg, 'error');
      },
    });
  }

  alSeleccionarFoto(event: Event): void {
    const input = event.target as HTMLInputElement;
    const archivo = input.files?.[0] || null;
    this.errorFoto.set(null);
    this.liberarPrevisualizacion();

    if (!archivo) {
      this.fotoSeleccionada.set(null);
      return;
    }

    if (!archivo.type.startsWith('image/')) {
      this.fotoSeleccionada.set(null);
      this.errorFoto.set('El archivo debe ser una imagen válida.');
      return;
    }

    if (archivo.size > 5 * 1024 * 1024) {
      this.fotoSeleccionada.set(null);
      this.errorFoto.set('La imagen no puede superar los 5 MB.');
      return;
    }

    this.fotoSeleccionada.set(archivo);
    this.previsualizacionFoto.set(URL.createObjectURL(archivo));
  }

  crearUsuario(): void {
    if (this.formularioUsuario.invalid) {
      this.formularioUsuario.markAllAsTouched();
      return;
    }

    const foto = this.fotoSeleccionada();
    if (!foto) {
      this.errorFoto.set('La imagen de perfil es obligatoria.');
      return;
    }

    const valores = this.formularioUsuario.getRawValue();
    const formData = new FormData();
    formData.append('nombre', valores.nombre.trim());
    formData.append('apellido', valores.apellido.trim());
    formData.append('correo', valores.correo.trim());
    formData.append('nombreUsuario', valores.nombreUsuario.trim());
    formData.append('password', valores.password);
    formData.append('fechaNacimiento', valores.fechaNacimiento);
    formData.append('descripcionBreve', valores.descripcionBreve.trim());
    formData.append('perfil', valores.perfil);
    formData.append('fotoPerfil', foto);

    this.enviando.set(true);
    this.usuariosService.crearUsuario(formData).subscribe({
      next: (resp) => {
        this.enviando.set(false);
        this.formularioUsuario.reset({ perfil: 'usuario' });
        this.fotoSeleccionada.set(null);
        this.liberarPrevisualizacion();
        this.usuarios.update((lista) => [resp.usuario, ...lista]);
        this.modalService.mostrar(
          'Usuario creado',
          `Se registró a @${resp.usuario.nombreUsuario} como ${resp.usuario.perfil}.`,
          'exito',
        );
      },
      error: (err) => {
        this.enviando.set(false);
        const msg = Array.isArray(err.error?.message)
          ? err.error.message.join('. ')
          : err.error?.message || 'No se pudo crear el usuario.';
        this.modalService.mostrar('Error al crear usuario', msg, 'error');
      },
    });
  }

  alternarEstadoUsuario(usuario: Usuario): void {
    if (this.procesandoId()) {
      return;
    }

    if (usuario.activo) {
      this.modalService.confirmar(
        'Deshabilitar usuario',
        `¿Seguro que querés deshabilitar a @${usuario.nombreUsuario}? No podrá volver a iniciar sesión.`,
        () => {
          this.procesandoId.set(usuario._id);
          this.usuariosService.deshabilitarUsuario(usuario._id).subscribe({
            next: (resp) => {
              this.procesandoId.set(null);
              this.actualizarUsuarioEnLista(resp.usuario);
              this.modalService.mostrar(
                'Usuario deshabilitado',
                `La cuenta de @${usuario.nombreUsuario} fue deshabilitada.`,
                'info',
              );
            },
            error: (err) => {
              this.procesandoId.set(null);
              const msg =
                err.error?.message || 'No se pudo deshabilitar el usuario.';
              this.modalService.mostrar('Error', msg, 'error');
            },
          });
        },
        'Sí, deshabilitar',
        'Cancelar',
      );
    } else {
      this.modalService.confirmar(
        'Habilitar usuario',
        `¿Querés volver a habilitar la cuenta de @${usuario.nombreUsuario}?`,
        () => {
          this.procesandoId.set(usuario._id);
          this.usuariosService.habilitarUsuario(usuario._id).subscribe({
            next: (resp) => {
              this.procesandoId.set(null);
              this.actualizarUsuarioEnLista(resp.usuario);
              this.modalService.mostrar(
                'Usuario habilitado',
                `La cuenta de @${usuario.nombreUsuario} fue rehabilitada.`,
                'exito',
              );
            },
            error: (err) => {
              this.procesandoId.set(null);
              const msg =
                err.error?.message || 'No se pudo habilitar el usuario.';
              this.modalService.mostrar('Error', msg, 'error');
            },
          });
        },
        'Sí, habilitar',
        'Cancelar',
      );
    }
  }

  esUsuarioActual(usuario: Usuario): boolean {
    return this.authService.usuarioActual()?._id === usuario._id;
  }

  private actualizarUsuarioEnLista(actualizado: Usuario): void {
    this.usuarios.update((lista) =>
      lista.map((u) => (u._id === actualizado._id ? actualizado : u)),
    );
  }

  private liberarPrevisualizacion(): void {
    const url = this.previsualizacionFoto();
    if (url) {
      URL.revokeObjectURL(url);
      this.previsualizacionFoto.set(null);
    }
  }
}
