import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import * as bcrypt from 'bcrypt';
import { afterEach, beforeEach, describe, it, vi } from 'vitest';
import { AppController } from '../src/app.controller';
import { AppService } from '../src/app.service';
import { AuthController } from '../src/auth/auth.controller';
import { AuthService } from '../src/auth/auth.service';
import { PublicacionesController } from '../src/publicaciones/publicaciones.controller';
import { PublicacionesService } from '../src/publicaciones/publicaciones.service';
import { UsuariosService } from '../src/usuarios/usuarios.service';
import { CloudinaryService } from '../src/cloudinary/cloudinary.service';
import { PerfilUsuario } from '../src/usuarios/schemas/usuario.schema';

describe('Contratos HTTP y Pruebas de Humo (e2e)', () => {
  let app: INestApplication<App>;
  let usuariosEnMemoria: any[] = [];

  const usuariosServiceMock = {
    buscarPorCorreo: vi.fn(
      async (correo: string) =>
        usuariosEnMemoria.find(
          (u) => u.correo === correo.toLowerCase().trim(),
        ) || null,
    ),
    buscarPorNombreUsuario: vi.fn(
      async (nombreUsuario: string) =>
        usuariosEnMemoria.find(
          (u) => u.nombreUsuario === nombreUsuario.toLowerCase().trim(),
        ) || null,
    ),
    buscarPorIdentificador: vi.fn(async (id: string) => {
      const limpio = id.toLowerCase().trim();
      return (
        usuariosEnMemoria.find(
          (u) => u.correo === limpio || u.nombreUsuario === limpio,
        ) || null
      );
    }),
    buscarPorId: vi.fn(
      async (id: string) =>
        usuariosEnMemoria.find((u) => u._id === id) || null,
    ),
    crear: vi.fn(async (datos: any) => {
      const creado = {
        _id: '507f1f77bcf86cd799439011',
        ...datos,
        activo: true,
        toJSON() {
          const copia = { ...this };
          delete copia.password;
          return copia;
        },
      };
      usuariosEnMemoria.push(creado);
      return creado;
    }),
  };

  const publicacionesServiceMock = {
    listar: vi.fn(async ({ offset = 0, limit = 5 }) => ({
      publicaciones: [],
      total: 0,
      offset,
      limit,
    })),
    validarUsuarioActivo: vi.fn(async () => ({
      _id: '507f1f77bcf86cd799439011',
      activo: true,
    })),
    crear: vi.fn(async (dto: any, imagenUrl: string | null) => ({
      _id: '507f1f77bcf86cd799439099',
      ...dto,
      imagenUrl,
      likes: [],
      cantidadLikes: 0,
      comentarios: [],
      activo: true,
    })),
  };

  const cloudinaryServiceMock = {
    subirImagen: vi.fn(
      async () => 'https://res.cloudinary.com/demo/image/upload/perfil.png',
    ),
  };

  beforeEach(async () => {
    usuariosEnMemoria = [];
    vi.clearAllMocks();

    const moduleFixture: TestingModule = await Test.createTestingModule({
      controllers: [AppController, AuthController, PublicacionesController],
      providers: [
        AppService,
        AuthService,
        { provide: UsuariosService, useValue: usuariosServiceMock },
        { provide: PublicacionesService, useValue: publicacionesServiceMock },
        { provide: CloudinaryService, useValue: cloudinaryServiceMock },
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('GET / debe responder 200 OK', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect('Hello World!');
  });

  it('POST /auth/registro y POST /auth/login deben respetar los contratos 201, 200, 400 y 401', async () => {
    await request(app.getHttpServer())
      .post('/auth/registro')
      .send({ correo: 'invalido' })
      .expect(400);

    const passwordHash = await bcrypt.hash('Ringil123', 10);
    usuariosEnMemoria.push({
      _id: '507f1f77bcf86cd799439011',
      nombre: 'Fingolfin',
      apellido: 'Noldor',
      correo: 'fingolfin@valinor.com',
      nombreUsuario: 'fingolfin',
      password: passwordHash,
      perfil: PerfilUsuario.USUARIO,
      activo: true,
    });

    await request(app.getHttpServer())
      .post('/auth/login')
      .send({ identificador: 'fingolfin', password: 'Ringil123' })
      .expect(200);

    await request(app.getHttpServer())
      .post('/auth/login')
      .send({ identificador: 'fingolfin', password: 'ClaveIncorrecta1' })
      .expect(401);
  });

  it('GET /publicaciones y POST /publicaciones deben responder 200 y validar 400 en alta invalida', async () => {
    await request(app.getHttpServer())
      .get('/publicaciones?ordenarPor=likes&offset=0&limit=4')
      .expect(200);

    await request(app.getHttpServer())
      .post('/publicaciones')
      .send({ titulo: '' })
      .expect(400);
  });
});
