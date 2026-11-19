import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import { App } from 'supertest/types.js';
import * as bcrypt from 'bcrypt';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppController } from '../src/app.controller';
import { AppService } from '../src/app.service';
import { AuthController } from '../src/auth/auth.controller';
import { AuthService } from '../src/auth/auth.service';
import { PublicacionesController } from '../src/publicaciones/publicaciones.controller';
import { ComentariosController } from '../src/publicaciones/comentarios.controller';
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
    obtenerPorId: vi.fn(async (id: string) => ({
      _id: id,
      titulo: 'Post detalle',
      descripcion: 'Contenido',
      likes: [],
      cantidadLikes: 0,
      comentarios: [],
      activo: true,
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
    listarComentarios: vi.fn(async (_id: string, { offset = 0, limit = 5 }) => ({
      comentarios: [],
      total: 0,
      offset,
      limit,
      hayMas: false,
    })),
    agregarComentario: vi.fn(async (_id: string, usuarioId: string, mensaje: string) => ({
      _id: '507f1f77bcf86cd799439088',
      usuario: usuarioId,
      mensaje,
      modificado: false,
      createdAt: new Date(),
    })),
    editarComentario: vi.fn(async (_pubId: string, comentarioId: string, usuarioId: string, mensaje: string) => ({
      _id: comentarioId,
      usuario: usuarioId,
      mensaje,
      modificado: true,
      createdAt: new Date(),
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

    const jwtService = new JwtService({
      secret: 'test_secret_e2e_fingolface',
      signOptions: { expiresIn: '15m' },
    });

    const moduleFixture: TestingModule = await Test.createTestingModule({
      controllers: [
        AppController,
        AuthController,
        PublicacionesController,
        ComentariosController,
      ],
      providers: [
        AppService,
        AuthService,
        { provide: JwtService, useValue: jwtService },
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

  it('POST /auth/login, /auth/autorizar y /auth/refrescar deben gestionar JWT y devolver 200/401', async () => {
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

    const loginRes = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ identificador: 'fingolfin', password: 'Ringil123' })
      .expect(200);

    expect(loginRes.body.token).toBeDefined();
    const token = loginRes.body.token;

    await request(app.getHttpServer())
      .post('/auth/autorizar')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    await request(app.getHttpServer())
      .post('/auth/refrescar')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    await request(app.getHttpServer())
      .post('/auth/autorizar')
      .set('Authorization', 'Bearer token_falso')
      .expect(401);

    await request(app.getHttpServer())
      .post('/auth/login')
      .send({ identificador: 'fingolfin', password: 'ClaveIncorrecta1' })
      .expect(401);
  });

  it('GET/POST/PUT de publicaciones y comentarios deben responder 200/201/400', async () => {
    await request(app.getHttpServer())
      .get('/publicaciones?ordenarPor=likes&offset=0&limit=4')
      .expect(200);

    await request(app.getHttpServer())
      .post('/publicaciones')
      .send({ titulo: '' })
      .expect(400);

    await request(app.getHttpServer())
      .get('/publicaciones/507f1f77bcf86cd799439099/comentarios?offset=0&limit=4')
      .expect(200);
  });
});
