import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { vi } from 'vitest';
import { App } from './app';
import { routes } from './app.routes';
import { RegistroComponent } from './pages/registro/registro';
import { PublicacionesComponent } from './pages/publicaciones/publicaciones';
import { AuthService } from './services/auth.service';
import { ModalService } from './services/modal.service';
import { TiempoRelativoPipe } from './pipes/tiempo-relativo.pipe';
import { TruncarTextoPipe } from './pipes/truncar-texto.pipe';
import { RolEtiquetaPipe } from './pipes/rol-etiqueta.pipe';

describe('App y Pruebas del Sprint 1, 2, 3 y 4', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter(routes), provideHttpClient()],
    }).compileComponents();
  });

  it('debe crear la aplicacion correctamente', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('debe renderizar la barra de navegacion con enlaces acordes al estado de sesion', async () => {
    const fixture = TestBed.createComponent(App);
    const authService = TestBed.inject(AuthService);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.marca-texto')?.textContent).toContain(
      'Fingolface',
    );
    expect(compiled.querySelectorAll('.navbar-links a').length).toBe(2);

    authService.usuarioActual.set({
      _id: '507f1f77bcf86cd799439011',
      nombre: 'Fingolfin',
      apellido: 'Noldor',
      correo: 'fingolfin@valinor.com',
      nombreUsuario: 'fingolfin',
      fechaNacimiento: '1999-05-10',
      descripcionBreve: 'Alto Rey',
      fotoPerfilUrl: 'https://res.cloudinary.com/foto.png',
      perfil: 'administrador',
      activo: true,
    });
    fixture.detectChanges();
    expect(compiled.querySelectorAll('.navbar-links a').length).toBe(4);
  });

  it('debe proteger rutas privadas con authGuard y rutas de admin con adminGuard', async () => {
    const fixture = TestBed.createComponent(App);
    const router = TestBed.inject(Router);
    const authService = TestBed.inject(AuthService);
    await fixture.whenStable();

    await router.navigateByUrl('/publicaciones');
    await fixture.whenStable();
    expect(router.url).toBe('/login');

    authService.tokenActual.set('token-prueba');
    authService.usuarioActual.set({
      _id: '507f1f77bcf86cd799439011',
      nombre: 'Fingolfin',
      apellido: 'Noldor',
      correo: 'fingolfin@valinor.com',
      nombreUsuario: 'fingolfin',
      fechaNacimiento: '1999-05-10',
      descripcionBreve: 'Alto Rey',
      fotoPerfilUrl: 'https://res.cloudinary.com/foto.png',
      perfil: 'usuario',
      activo: true,
    });

    await router.navigateByUrl('/publicaciones');
    await fixture.whenStable();
    expect(router.url).toBe('/publicaciones');

    await router.navigateByUrl('/dashboard/usuarios');
    await fixture.whenStable();
    expect(router.url).toBe('/publicaciones');

    authService.usuarioActual.update((u) =>
      u ? { ...u, perfil: 'administrador' } : null,
    );

    await router.navigateByUrl('/dashboard/usuarios');
    await fixture.whenStable();
    expect(router.url).toBe('/dashboard/usuarios');
  });

  it('debe transformar correctamente las 3 pipes propias', () => {
    const tiempoPipe = new TiempoRelativoPipe();
    const truncarPipe = new TruncarTextoPipe();
    const rolPipe = new RolEtiquetaPipe();

    expect(tiempoPipe.transform(new Date())).toBe('hace unos segundos');
    expect(truncarPipe.transform('Texto muy largo para probar', 10)).toBe(
      'Texto muy...',
    );
    expect(rolPipe.transform('administrador')).toBe('Administrador');
    expect(rolPipe.transform('usuario')).toBe('Usuario');
  });

  it('debe revocar las Object URLs al reemplazar la foto o destruir el componente de registro', () => {
    const createSpy = vi
      .spyOn(URL, 'createObjectURL')
      .mockReturnValueOnce('blob:foto-1')
      .mockReturnValueOnce('blob:foto-2');
    const revokeSpy = vi
      .spyOn(URL, 'revokeObjectURL')
      .mockImplementation(() => {});

    const fixture = TestBed.createComponent(RegistroComponent);
    const componente = fixture.componentInstance;

    const archivo1 = new File(['contenido1'], 'avatar1.png', {
      type: 'image/png',
    });
    const archivo2 = new File(['contenido2'], 'avatar2.png', {
      type: 'image/png',
    });

    componente.alSeleccionarArchivo({
      target: { files: [archivo1], value: 'avatar1.png' },
    } as unknown as Event);
    expect(componente.vistaPreviaUrl()).toBe('blob:foto-1');

    componente.alSeleccionarArchivo({
      target: { files: [archivo2], value: 'avatar2.png' },
    } as unknown as Event);
    expect(revokeSpy).toHaveBeenCalledWith('blob:foto-1');
    expect(componente.vistaPreviaUrl()).toBe('blob:foto-2');

    fixture.destroy();
    expect(revokeSpy).toHaveBeenCalledWith('blob:foto-2');

    createSpy.mockRestore();
    revokeSpy.mockRestore();
  });

  it('debe revocar las Object URLs al reemplazar, quitar o destruir la imagen en PublicacionesComponent', () => {
    const createSpy = vi
      .spyOn(URL, 'createObjectURL')
      .mockReturnValueOnce('blob:pub-1')
      .mockReturnValueOnce('blob:pub-2');
    const revokeSpy = vi
      .spyOn(URL, 'revokeObjectURL')
      .mockImplementation(() => {});

    const fixture = TestBed.createComponent(PublicacionesComponent);
    const componente = fixture.componentInstance;

    const img1 = new File(['img1'], 'post1.png', { type: 'image/png' });
    const img2 = new File(['img2'], 'post2.png', { type: 'image/png' });

    componente.alSeleccionarImagen({
      target: { files: [img1], value: 'post1.png' },
    } as unknown as Event);
    expect(componente.vistaPreviaUrl()).toBe('blob:pub-1');

    componente.alSeleccionarImagen({
      target: { files: [img2], value: 'post2.png' },
    } as unknown as Event);
    expect(revokeSpy).toHaveBeenCalledWith('blob:pub-1');

    componente.quitarImagenSeleccionada();
    expect(revokeSpy).toHaveBeenCalledWith('blob:pub-2');

    createSpy.mockRestore();
    revokeSpy.mockRestore();
  });

  it('debe mostrar el modal de aviso de 5 minutos restantes al cumplirse el contador de sesion', () => {
    vi.useFakeTimers();
    const authService = TestBed.inject(AuthService);
    const modalService = TestBed.inject(ModalService);

    authService.usuarioActual.set({
      _id: '507f1f77bcf86cd799439011',
      nombre: 'Fingolfin',
      apellido: 'Noldor',
      correo: 'fingolfin@valinor.com',
      nombreUsuario: 'fingolfin',
      fechaNacimiento: '1999-05-10',
      descripcionBreve: 'Alto Rey',
      fotoPerfilUrl: 'https://res.cloudinary.com/foto.png',
      perfil: 'usuario',
      activo: true,
    });

    authService.iniciarContadorSesion(1000, 1500);
    vi.advanceTimersByTime(1000);

    expect(modalService.estado().visible).toBe(true);
    expect(modalService.estado().esConfirmacion).toBe(true);
    expect(modalService.estado().titulo).toContain('5 minutos');

    authService.detenerContadorSesion();
    vi.useRealTimers();
  });
});
