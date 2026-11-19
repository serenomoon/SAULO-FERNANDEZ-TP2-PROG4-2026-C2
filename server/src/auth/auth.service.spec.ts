import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import * as bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from './auth.service';
import { RegistroDto } from './dto/registro.dto';
import { UsuariosService } from '../usuarios/usuarios.service';
import {
  PerfilUsuario,
  Usuario,
  UsuarioSchema,
} from '../usuarios/schemas/usuario.schema';

describe('AuthService (Sprint 1, 2 y 3)', () => {
  let authService: AuthService;
  let jwtService: JwtService;
  let usuariosServiceMock: {
    buscarPorCorreo: ReturnType<typeof vi.fn>;
    buscarPorNombreUsuario: ReturnType<typeof vi.fn>;
    buscarPorIdentificador: ReturnType<typeof vi.fn>;
    buscarPorId: ReturnType<typeof vi.fn>;
    crear: ReturnType<typeof vi.fn>;
  };

  const datosRegistroValido = {
    nombre: 'Fingolfin',
    apellido: 'Noldor',
    correo: 'fingolfin@valinor.com',
    nombreUsuario: 'fingolfin',
    password: 'Ringil123',
    fechaNacimiento: '1999-05-10',
    descripcionBreve: 'Alto Rey de los Noldor',
  };

  beforeEach(() => {
    usuariosServiceMock = {
      buscarPorCorreo: vi.fn(),
      buscarPorNombreUsuario: vi.fn(),
      buscarPorIdentificador: vi.fn(),
      buscarPorId: vi.fn(),
      crear: vi.fn(),
    };

    jwtService = new JwtService({
      secret: 'test_secret_fingolface',
      signOptions: { expiresIn: '15m' },
    });

    authService = new AuthService(
      usuariosServiceMock as unknown as UsuariosService,
      jwtService,
    );
  });

  it('debe registrar un usuario valido con perfil usuario y contrasena hasheada', async () => {
    usuariosServiceMock.buscarPorCorreo.mockResolvedValue(null);
    usuariosServiceMock.buscarPorNombreUsuario.mockResolvedValue(null);
    usuariosServiceMock.crear.mockImplementation(
      async (datos: Partial<Usuario>) => ({
        _id: '507f1f77bcf86cd799439011',
        ...datos,
        activo: true,
      }),
    );

    const resultado = await authService.registrar(
      datosRegistroValido,
      'https://res.cloudinary.com/demo/image/upload/perfil.png',
    );

    expect(resultado.correo).toBe('fingolfin@valinor.com');
    expect(resultado.nombreUsuario).toBe('fingolfin');
    expect(resultado.perfil).toBe(PerfilUsuario.USUARIO);
    expect(resultado.password).not.toBe(datosRegistroValido.password);
    expect(await bcrypt.compare('Ringil123', resultado.password)).toBe(true);
  });

  it('debe rechazar el registro si el correo o el nombre de usuario estan duplicados', async () => {
    usuariosServiceMock.buscarPorCorreo.mockResolvedValueOnce({
      _id: '1',
      correo: datosRegistroValido.correo,
    });

    await expect(
      authService.registrar(
        datosRegistroValido,
        'https://res.cloudinary.com/foto.png',
      ),
    ).rejects.toThrow(BadRequestException);

    usuariosServiceMock.buscarPorCorreo.mockResolvedValueOnce(null);
    usuariosServiceMock.buscarPorNombreUsuario.mockResolvedValueOnce({
      _id: '2',
      nombreUsuario: datosRegistroValido.nombreUsuario,
    });

    await expect(
      authService.registrar(
        datosRegistroValido,
        'https://res.cloudinary.com/foto.png',
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('debe rechazar en RegistroDto una contrasena invalida (sin mayuscula, sin numero o menor a 8 caracteres)', async () => {
    const dtoInvalido = plainToInstance(RegistroDto, {
      ...datosRegistroValido,
      password: 'corta',
    });

    const errores = await validate(dtoInvalido);
    expect(errores.length).toBeGreaterThan(0);
    expect(errores.some((e) => e.property === 'password')).toBe(true);
  });

  it('debe permitir login tanto por correo como por nombre de usuario', async () => {
    const hash = await bcrypt.hash('Ringil123', 10);
    const usuarioGuardado = {
      _id: '507f1f77bcf86cd799439011',
      correo: 'fingolfin@valinor.com',
      nombreUsuario: 'fingolfin',
      password: hash,
      activo: true,
      perfil: PerfilUsuario.USUARIO,
    };

    usuariosServiceMock.buscarPorIdentificador.mockResolvedValue(
      usuarioGuardado,
    );

    const porCorreo = await authService.login({
      identificador: 'fingolfin@valinor.com',
      password: 'Ringil123',
    });
    expect(porCorreo.nombreUsuario).toBe('fingolfin');

    const porUsername = await authService.login({
      identificador: 'fingolfin',
      password: 'Ringil123',
    });
    expect(porUsername.correo).toBe('fingolfin@valinor.com');
  });

  it('debe rechazar el login si la cuenta esta deshabilitada (baja logica)', async () => {
    const hash = await bcrypt.hash('Ringil123', 10);
    usuariosServiceMock.buscarPorIdentificador.mockResolvedValue({
      _id: '507f1f77bcf86cd799439011',
      correo: 'fingolfin@valinor.com',
      nombreUsuario: 'fingolfin',
      password: hash,
      activo: false,
    });

    await expect(
      authService.login({
        identificador: 'fingolfin',
        password: 'Ringil123',
      }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('debe omitir el campo password al serializar el documento de usuario a JSON', () => {
    const ModeloUsuario =
      mongoose.models[Usuario.name] ||
      mongoose.model(Usuario.name, UsuarioSchema);

    const doc = new ModeloUsuario({
      nombre: 'Fingolfin',
      apellido: 'Noldor',
      correo: 'fingolfin@valinor.com',
      nombreUsuario: 'fingolfin',
      password: 'hash_secreto_bcrypt',
      fechaNacimiento: new Date('1999-05-10'),
      descripcionBreve: 'Alto Rey',
      fotoPerfilUrl: 'https://res.cloudinary.com/foto.png',
      perfil: PerfilUsuario.USUARIO,
      activo: true,
    });

    const json = doc.toJSON();
    expect(json.correo).toBe('fingolfin@valinor.com');
    expect(json).not.toHaveProperty('password');
  });

  it('debe generar token JWT con vencimiento de 15m, autorizarlo y refrescarlo', async () => {
    const usuarioDoc: any = {
      _id: '507f1f77bcf86cd799439011',
      correo: 'fingolfin@valinor.com',
      nombreUsuario: 'fingolfin',
      perfil: PerfilUsuario.USUARIO,
      activo: true,
    };

    usuariosServiceMock.buscarPorId.mockResolvedValue(usuarioDoc);

    const token = await authService.generarToken(usuarioDoc);
    expect(typeof token).toBe('string');

    const decodificado: any = jwtService.decode(token);
    expect(decodificado.sub).toBe('507f1f77bcf86cd799439011');
    expect(decodificado.correo).toBe('fingolfin@valinor.com');
    expect(decodificado.nombreUsuario).toBe('fingolfin');
    expect(decodificado.perfil).toBe(PerfilUsuario.USUARIO);
    expect(decodificado.exp - decodificado.iat).toBe(15 * 60);

    const autorizado = await authService.autorizar(token);
    expect(autorizado.nombreUsuario).toBe('fingolfin');

    const refrescado = await authService.refrescar(token);
    expect(typeof refrescado.token).toBe('string');

    await expect(authService.autorizar('token.invalido.123')).rejects.toThrow(
      UnauthorizedException,
    );
  });
});
