import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { Types } from 'mongoose';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PublicacionesService } from './publicaciones.service';
import { CrearPublicacionDto } from './dto/crear-publicacion.dto';
import { UsuariosService } from '../usuarios/usuarios.service';
import { PerfilUsuario } from '../usuarios/schemas/usuario.schema';

describe('PublicacionesService (Sprint 2 y 3)', () => {
  let service: PublicacionesService;
  let publicacionesEnMemoria: any[] = [];
  let usuariosEnMemoria: Record<string, any> = {};

  const autorId = new Types.ObjectId('507f1f77bcf86cd799439011').toString();
  const otroUsuarioId = new Types.ObjectId(
    '507f1f77bcf86cd799439012',
  ).toString();
  const adminId = new Types.ObjectId('507f1f77bcf86cd799439013').toString();

  let ultimoSortAplicado: Record<string, 1 | -1> = {};

  const crearQueryListado = (filtro: Record<string, any>) => {
    let criterioSort: Record<string, 1 | -1> = { createdAt: -1, _id: -1 };
    let skipVal = 0;
    let limitVal = 5;

    const query = {
      sort: vi.fn((sortObj: Record<string, 1 | -1>) => {
        criterioSort = sortObj;
        ultimoSortAplicado = sortObj;
        return query;
      }),
      skip: vi.fn((n: number) => {
        skipVal = n;
        return query;
      }),
      limit: vi.fn((n: number) => {
        limitVal = n;
        return query;
      }),
      populate: vi.fn(() => query),
      exec: vi.fn(async () => {
        const filtradas = publicacionesEnMemoria.filter((p) => {
          if (filtro.activo !== undefined && p.activo !== filtro.activo) {
            return false;
          }
          if (
            filtro.usuario &&
            p.usuario.toString() !== filtro.usuario.toString()
          ) {
            return false;
          }
          return true;
        });

        filtradas.sort((a, b) => {
          if (criterioSort.cantidadLikes) {
            const diffLikes = b.cantidadLikes - a.cantidadLikes;
            if (diffLikes !== 0) return diffLikes;
          }
          const diffFecha =
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
          if (diffFecha !== 0) return diffFecha;
          return b._id.toString().localeCompare(a._id.toString());
        });

        return filtradas.slice(skipVal, skipVal + limitVal);
      }),
    };

    return query;
  };

  const publicacionModelMock: any = vi.fn().mockImplementation((datos: any) => {
    const doc = {
      _id: new Types.ObjectId(),
      ...datos,
      createdAt: datos.createdAt || new Date(),
      save: vi.fn(async () => {
        publicacionesEnMemoria.push(doc);
        return doc;
      }),
      populate: vi.fn(async () => doc),
    };
    return doc;
  });

  publicacionModelMock.find = vi.fn((filtro: Record<string, any>) =>
    crearQueryListado(filtro),
  );

  publicacionModelMock.countDocuments = vi.fn((filtro: Record<string, any>) => ({
    exec: vi.fn(async () =>
      publicacionesEnMemoria.filter((p) => {
        if (filtro.activo !== undefined && p.activo !== filtro.activo) {
          return false;
        }
        if (
          filtro.usuario &&
          p.usuario.toString() !== filtro.usuario.toString()
        ) {
          return false;
        }
        return true;
      }).length,
    ),
  }));

  publicacionModelMock.findOne = vi.fn((filtro: Record<string, any>) => {
    const cadena = {
      populate: vi.fn(() => cadena),
      exec: vi.fn(async () => {
        return (
          publicacionesEnMemoria.find((p) => {
            if (
              filtro._id &&
              p._id.toString() !== filtro._id.toString()
            ) {
              return false;
            }
            if (filtro.activo !== undefined && p.activo !== filtro.activo) {
              return false;
            }
            if (filtro['comentarios._id']) {
              const cid = filtro['comentarios._id'].toString();
              return (p.comentarios || []).some(
                (c: any) => String(c._id) === cid,
              );
            }
            return true;
          }) || null
        );
      }),
    };
    return cadena;
  });

  publicacionModelMock.exists = vi.fn((filtro: Record<string, any>) => ({
    exec: vi.fn(async () => {
      const encontrada = publicacionesEnMemoria.find(
        (p) =>
          p._id.toString() === filtro._id.toString() &&
          (filtro.activo === undefined || p.activo === filtro.activo),
      );
      return encontrada ? { _id: encontrada._id } : null;
    }),
  }));

  publicacionModelMock.findOneAndUpdate = vi.fn(
    (filtro: Record<string, any>, update: Record<string, any>) => {
      const cadena = {
        populate: vi.fn(() => cadena),
        exec: vi.fn(async () => {
          const pub = publicacionesEnMemoria.find(
            (p) => p._id.toString() === filtro._id.toString() && p.activo,
          );
          if (!pub) return null;

          if (filtro.likes?.$ne) {
            const yaTiene = pub.likes.some(
              (id: Types.ObjectId) =>
                id.toString() === filtro.likes.$ne.toString(),
            );
            if (yaTiene) return null;
          } else if (filtro.likes) {
            const tiene = pub.likes.some(
              (id: Types.ObjectId) => id.toString() === filtro.likes.toString(),
            );
            if (!tiene) return null;
          }

          if (update.$addToSet?.likes) {
            pub.likes.push(update.$addToSet.likes);
          }
          if (update.$pull?.likes) {
            pub.likes = pub.likes.filter(
              (id: Types.ObjectId) =>
                id.toString() !== update.$pull.likes.toString(),
            );
          }
          if (update.$inc?.cantidadLikes) {
            pub.cantidadLikes += update.$inc.cantidadLikes;
          }

          return pub;
        }),
      };
      return cadena;
    },
  );

  const usuariosServiceMock = {
    buscarPorId: vi.fn(async (id: string) => usuariosEnMemoria[id] || null),
  };

  beforeEach(() => {
    publicacionesEnMemoria = [];
    ultimoSortAplicado = {};
    usuariosEnMemoria = {
      [autorId]: {
        _id: autorId,
        nombreUsuario: 'fingolfin',
        perfil: PerfilUsuario.USUARIO,
        activo: true,
      },
      [otroUsuarioId]: {
        _id: otroUsuarioId,
        nombreUsuario: 'feanor',
        perfil: PerfilUsuario.USUARIO,
        activo: true,
      },
      [adminId]: {
        _id: adminId,
        nombreUsuario: 'manwe',
        perfil: PerfilUsuario.ADMINISTRADOR,
        activo: true,
      },
    };

    vi.clearAllMocks();
    service = new PublicacionesService(
      publicacionModelMock,
      usuariosServiceMock as unknown as UsuariosService,
    );
  });

  it('1. debe ordenar por fecha (por defecto) o por cantidad de likes usando _id como desempate', async () => {
    publicacionesEnMemoria.push(
      {
        _id: new Types.ObjectId('507f1f77bcf86cd799439021'),
        titulo: 'Post Antiguo con muchos likes',
        descripcion: 'Desc 1',
        usuario: new Types.ObjectId(autorId),
        likes: [],
        cantidadLikes: 10,
        activo: true,
        createdAt: new Date('2026-01-01T10:00:00Z'),
      },
      {
        _id: new Types.ObjectId('507f1f77bcf86cd799439022'),
        titulo: 'Post Nuevo con pocos likes',
        descripcion: 'Desc 2',
        usuario: new Types.ObjectId(autorId),
        likes: [],
        cantidadLikes: 1,
        activo: true,
        createdAt: new Date('2026-01-02T10:00:00Z'),
      },
    );

    const porFecha = await service.listar({ ordenarPor: 'fecha' });
    expect(ultimoSortAplicado).toEqual({ createdAt: -1, _id: -1 });
    expect(porFecha.publicaciones[0].titulo).toBe(
      'Post Nuevo con pocos likes',
    );

    const porLikes = await service.listar({ ordenarPor: 'likes' });
    expect(ultimoSortAplicado).toEqual({
      cantidadLikes: -1,
      createdAt: -1,
      _id: -1,
    });
    expect(porLikes.publicaciones[0].titulo).toBe(
      'Post Antiguo con muchos likes',
    );
  });

  it('2. debe devolver paginas disjuntas al paginar con offset y limit', async () => {
    for (let i = 1; i <= 5; i++) {
      publicacionesEnMemoria.push({
        _id: new Types.ObjectId(`507f1f77bcf86cd79943903${i}`),
        titulo: `Publicacion ${i}`,
        descripcion: `Contenido ${i}`,
        usuario: new Types.ObjectId(autorId),
        likes: [],
        cantidadLikes: 0,
        activo: true,
        createdAt: new Date(2026, 0, i),
      });
    }

    const pagina1 = await service.listar({ offset: 0, limit: 2 });
    const pagina2 = await service.listar({ offset: 2, limit: 2 });

    expect(pagina1.publicaciones).toHaveLength(2);
    expect(pagina2.publicaciones).toHaveLength(2);

    const idsPagina1 = pagina1.publicaciones.map((p: any) => p._id.toString());
    const idsPagina2 = pagina2.publicaciones.map((p: any) => p._id.toString());

    const interseccion = idsPagina1.filter((id: string) =>
      idsPagina2.includes(id),
    );
    expect(interseccion).toHaveLength(0);
  });

  it('3. debe rechazar el alta invalida (DTO incompleto o usuario inexistente/inactivo)', async () => {
    const dtoInvalido = plainToInstance(CrearPublicacionDto, {
      titulo: '',
      descripcion: '',
      usuarioId: 'id-invalido',
    });
    const errores = await validate(dtoInvalido);
    expect(errores.length).toBeGreaterThan(0);

    const idInexistente = new Types.ObjectId().toString();
    await expect(
      service.crear(
        {
          titulo: 'Titulo valido',
          descripcion: 'Descripcion valida',
          usuarioId: idInexistente,
        },
        null,
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('4. debe permitir la baja logica solo al autor o a un administrador y rechazar a otros usuarios', async () => {
    const pubId1 = new Types.ObjectId('507f1f77bcf86cd799439041');
    const pubId2 = new Types.ObjectId('507f1f77bcf86cd799439042');

    const pub1 = {
      _id: pubId1,
      titulo: 'Post de Fingolfin 1',
      usuario: new Types.ObjectId(autorId),
      activo: true,
      save: vi.fn(async function (this: any) {
        return this;
      }),
    };
    const pub2 = {
      _id: pubId2,
      titulo: 'Post de Fingolfin 2',
      usuario: new Types.ObjectId(autorId),
      activo: true,
      save: vi.fn(async function (this: any) {
        return this;
      }),
    };
    publicacionesEnMemoria.push(pub1, pub2);

    await expect(
      service.eliminarLogico(pubId1.toString(), otroUsuarioId),
    ).rejects.toThrow(ForbiddenException);

    await service.eliminarLogico(pubId1.toString(), autorId);
    expect(pub1.activo).toBe(false);

    await service.eliminarLogico(pubId2.toString(), adminId);
    expect(pub2.activo).toBe(false);
  });

  it('5 y 6. debe permitir dar like una sola vez, rechazar duplicado de like y rechazar quita sin like previo', async () => {
    const pubId = new Types.ObjectId('507f1f77bcf86cd799439051');
    publicacionesEnMemoria.push({
      _id: pubId,
      titulo: 'Post para reaccionar',
      descripcion: 'Texto',
      usuario: new Types.ObjectId(autorId),
      likes: [],
      cantidadLikes: 0,
      activo: true,
    });

    await expect(
      service.quitarMeGusta(pubId.toString(), otroUsuarioId),
    ).rejects.toThrow(BadRequestException);

    const conLike = await service.darMeGusta(pubId.toString(), otroUsuarioId);
    expect(conLike.cantidadLikes).toBe(1);

    await expect(
      service.darMeGusta(pubId.toString(), otroUsuarioId),
    ).rejects.toThrow(BadRequestException);

    const sinLike = await service.quitarMeGusta(
      pubId.toString(),
      otroUsuarioId,
    );
    expect(sinLike.cantidadLikes).toBe(0);
  });

  it('7. debe devolver como maximo las ultimas 3 publicaciones del usuario para Mi Perfil', async () => {
    for (let i = 1; i <= 5; i++) {
      publicacionesEnMemoria.push({
        _id: new Types.ObjectId(`507f1f77bcf86cd79943906${i}`),
        titulo: `Post de autor ${i}`,
        descripcion: 'Texto',
        usuario: new Types.ObjectId(autorId),
        likes: [],
        cantidadLikes: 0,
        comentarios: [
          {
            usuario: new Types.ObjectId(otroUsuarioId),
            mensaje: `Comentario en post ${i}`,
            createdAt: new Date(),
          },
        ],
        activo: true,
        createdAt: new Date(2026, 0, i),
      });
    }

    const resultadoPerfil = await service.listar({
      usuarioId: autorId,
      ordenarPor: 'fecha',
      offset: 0,
      limit: 3,
    });

    expect(resultadoPerfil.publicaciones).toHaveLength(3);
    expect(resultadoPerfil.publicaciones[0].titulo).toBe('Post de autor 5');
    expect(resultadoPerfil.publicaciones[0].comentarios).toHaveLength(1);
  });

  it('8. debe agregar comentarios, editarlos marcando modificado: true (solo el autor) y paginarlos ordenados mas recientes primero', async () => {
    const pubId = new Types.ObjectId('507f1f77bcf86cd799439071');
    const pubDoc: any = {
      _id: pubId,
      titulo: 'Post con comentarios',
      descripcion: 'Texto',
      usuario: new Types.ObjectId(autorId),
      likes: [],
      cantidadLikes: 0,
      comentarios: [],
      activo: true,
      save: vi.fn(async function (this: any) {
        return this;
      }),
      populate: vi.fn(async function (this: any) {
        return this;
      }),
    };
    publicacionesEnMemoria.push(pubDoc);

    const c1 = await service.agregarComentario(
      pubId.toString(),
      autorId,
      'Primer comentario',
    );
    expect(c1.modificado).toBe(false);

    const c2 = await service.agregarComentario(
      pubId.toString(),
      otroUsuarioId,
      'Segundo comentario',
    );
    expect(c2.mensaje).toBe('Segundo comentario');

    await expect(
      service.editarComentario(
        pubId.toString(),
        String(c1._id),
        otroUsuarioId,
        'Intento ajeno',
      ),
    ).rejects.toThrow(ForbiddenException);

    const editado = await service.editarComentario(
      pubId.toString(),
      String(c1._id),
      autorId,
      'Primer comentario editado',
    );
    expect(editado.mensaje).toBe('Primer comentario editado');
    expect(editado.modificado).toBe(true);

    const pagina = await service.listarComentarios(pubId.toString(), {
      offset: 0,
      limit: 1,
    });
    expect(pagina.comentarios).toHaveLength(1);
    expect(pagina.total).toBe(2);
    expect(pagina.hayMas).toBe(true);
  });
});
