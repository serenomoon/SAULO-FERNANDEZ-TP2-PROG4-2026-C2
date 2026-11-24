import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  ComentarioAsociado,
  Publicacion,
  PublicacionDocument,
} from './schemas/publicacion.schema';
import { UsuariosService } from '../usuarios/usuarios.service';
import {
  PerfilUsuario,
  UsuarioDocument,
} from '../usuarios/schemas/usuario.schema';
import { CrearPublicacionDto } from './dto/crear-publicacion.dto';

const CAMPOS_USUARIO_POPULATE =
  'nombre apellido nombreUsuario fotoPerfilUrl perfil';

@Injectable()
export class PublicacionesService {
  constructor(
    @InjectModel(Publicacion.name)
    private readonly publicacionModel: Model<PublicacionDocument>,
    private readonly usuariosService: UsuariosService,
  ) {}

  async validarUsuarioActivo(usuarioId: string): Promise<UsuarioDocument> {
    if (!usuarioId || !Types.ObjectId.isValid(usuarioId)) {
      throw new BadRequestException('el identificador de usuario no es valido');
    }

    const usuario = await this.usuariosService.buscarPorId(usuarioId);
    if (!usuario || !usuario.activo) {
      throw new BadRequestException(
        'el usuario indicado no existe o se encuentra deshabilitado',
      );
    }

    return usuario;
  }

  async crear(
    dto: CrearPublicacionDto,
    imagenUrl: string | null,
  ): Promise<PublicacionDocument> {
    if (!dto.usuarioId) {
      throw new BadRequestException('el usuario creador es obligatorio');
    }
    await this.validarUsuarioActivo(dto.usuarioId);

    const nueva = new this.publicacionModel({
      titulo: dto.titulo.trim(),
      descripcion: dto.descripcion.trim(),
      imagenUrl,
      usuario: new Types.ObjectId(dto.usuarioId),
      likes: [],
      cantidadLikes: 0,
      comentarios: [],
      activo: true,
    });

    const guardada = await nueva.save();
    await guardada.populate('usuario', CAMPOS_USUARIO_POPULATE);
    await guardada.populate('comentarios.usuario', CAMPOS_USUARIO_POPULATE);
    return guardada;
  }

  async obtenerPorId(publicacionId: string): Promise<PublicacionDocument> {
    if (!Types.ObjectId.isValid(publicacionId)) {
      throw new BadRequestException(
        'el identificador de la publicacion no es valido',
      );
    }

    const publicacion = await this.publicacionModel
      .findOne({ _id: new Types.ObjectId(publicacionId), activo: true })
      .populate('usuario', CAMPOS_USUARIO_POPULATE)
      .populate('comentarios.usuario', CAMPOS_USUARIO_POPULATE)
      .exec();

    if (!publicacion) {
      throw new NotFoundException('la publicacion no existe');
    }

    return publicacion;
  }

  async listar(opciones: {
    ordenarPor?: string;
    usuarioId?: string;
    offset?: number;
    limit?: number;
  }) {
    const filtro: Record<string, any> = { activo: true };

    if (opciones.usuarioId) {
      if (!Types.ObjectId.isValid(opciones.usuarioId)) {
        throw new BadRequestException(
          'el id de usuario para filtrar no es valido',
        );
      }
      filtro.usuario = new Types.ObjectId(opciones.usuarioId);
    }

    const criterioOrden: Record<string, 1 | -1> =
      opciones.ordenarPor === 'likes'
        ? { cantidadLikes: -1, createdAt: -1, _id: -1 }
        : { createdAt: -1, _id: -1 };

    const offset = Math.max(0, Number(opciones.offset) || 0);
    const limit = Math.max(1, Math.min(50, Number(opciones.limit) || 5));

    const [publicaciones, total] = await Promise.all([
      this.publicacionModel
        .find(filtro)
        .sort(criterioOrden)
        .skip(offset)
        .limit(limit)
        .populate('usuario', CAMPOS_USUARIO_POPULATE)
        .populate('comentarios.usuario', CAMPOS_USUARIO_POPULATE)
        .exec(),
      this.publicacionModel.countDocuments(filtro).exec(),
    ]);

    return {
      publicaciones,
      total,
      offset,
      limit,
    };
  }

  async eliminarLogico(
    publicacionId: string,
    usuarioId: string,
  ): Promise<{ mensaje: string }> {
    if (
      !Types.ObjectId.isValid(publicacionId) ||
      !Types.ObjectId.isValid(usuarioId)
    ) {
      throw new BadRequestException(
        'los identificadores enviados no son validos',
      );
    }

    const solicitante = await this.validarUsuarioActivo(usuarioId);

    const publicacion = await this.publicacionModel
      .findOne({ _id: new Types.ObjectId(publicacionId), activo: true })
      .exec();
    if (!publicacion) {
      throw new NotFoundException(
        'la publicacion no existe o ya fue eliminada',
      );
    }

    const esCreador = publicacion.usuario.toString() === usuarioId;
    const esAdmin = solicitante.perfil === PerfilUsuario.ADMINISTRADOR;

    if (!esCreador && !esAdmin) {
      throw new ForbiddenException(
        'solo el autor o un administrador pueden eliminar esta publicacion',
      );
    }

    publicacion.activo = false;
    await publicacion.save();

    return { mensaje: 'publicacion eliminada correctamente' };
  }

  async darMeGusta(
    publicacionId: string,
    usuarioId: string,
  ): Promise<PublicacionDocument> {
    if (!Types.ObjectId.isValid(publicacionId)) {
      throw new BadRequestException(
        'el identificador de la publicacion no es valido',
      );
    }

    await this.validarUsuarioActivo(usuarioId);

    const pubObjId = new Types.ObjectId(publicacionId);
    const usuarioObjId = new Types.ObjectId(usuarioId);

    const actualizada = await this.publicacionModel
      .findOneAndUpdate(
        {
          _id: pubObjId,
          activo: true,
          likes: { $ne: usuarioObjId },
        },
        {
          $addToSet: { likes: usuarioObjId },
          $inc: { cantidadLikes: 1 },
        },
        { returnDocument: 'after' },
      )
      .populate('usuario', CAMPOS_USUARIO_POPULATE)
      .populate('comentarios.usuario', CAMPOS_USUARIO_POPULATE)
      .exec();

    if (!actualizada) {
      const existeActiva = await this.publicacionModel
        .exists({ _id: pubObjId, activo: true })
        .exec();
      if (!existeActiva) {
        throw new NotFoundException('la publicacion no existe');
      }
      throw new BadRequestException('ya diste me gusta a esta publicacion');
    }

    return actualizada;
  }

  async quitarMeGusta(
    publicacionId: string,
    usuarioId: string,
  ): Promise<PublicacionDocument> {
    if (!Types.ObjectId.isValid(publicacionId)) {
      throw new BadRequestException(
        'el identificador de la publicacion no es valido',
      );
    }

    await this.validarUsuarioActivo(usuarioId);

    const pubObjId = new Types.ObjectId(publicacionId);
    const usuarioObjId = new Types.ObjectId(usuarioId);

    const actualizada = await this.publicacionModel
      .findOneAndUpdate(
        {
          _id: pubObjId,
          activo: true,
          likes: usuarioObjId,
        },
        {
          $pull: { likes: usuarioObjId },
          $inc: { cantidadLikes: -1 },
        },
        { returnDocument: 'after' },
      )
      .populate('usuario', CAMPOS_USUARIO_POPULATE)
      .populate('comentarios.usuario', CAMPOS_USUARIO_POPULATE)
      .exec();

    if (!actualizada) {
      const existeActiva = await this.publicacionModel
        .exists({ _id: pubObjId, activo: true })
        .exec();
      if (!existeActiva) {
        throw new NotFoundException('la publicacion no existe');
      }
      throw new BadRequestException(
        'no podes quitar el me gusta porque no habias reaccionado antes',
      );
    }

    return actualizada;
  }

  async agregarComentario(
    publicacionId: string,
    usuarioId: string,
    mensaje: string,
  ): Promise<ComentarioAsociado> {
    if (!Types.ObjectId.isValid(publicacionId)) {
      throw new BadRequestException(
        'el identificador de la publicacion no es valido',
      );
    }

    const textoLimpio = mensaje?.trim();
    if (!textoLimpio) {
      throw new BadRequestException('el mensaje del comentario es obligatorio');
    }

    await this.validarUsuarioActivo(usuarioId);

    const publicacion = await this.publicacionModel
      .findOne({ _id: new Types.ObjectId(publicacionId), activo: true })
      .exec();

    if (!publicacion) {
      throw new NotFoundException('la publicacion no existe');
    }

    const nuevoComentario: ComentarioAsociado = {
      _id: new Types.ObjectId(),
      usuario: new Types.ObjectId(usuarioId),
      mensaje: textoLimpio,
      modificado: false,
      createdAt: new Date(),
    };

    publicacion.comentarios.push(nuevoComentario);
    await publicacion.save();
    await publicacion.populate('comentarios.usuario', CAMPOS_USUARIO_POPULATE);

    const guardado =
      publicacion.comentarios[publicacion.comentarios.length - 1];
    return guardado;
  }

  async editarComentario(
    publicacionId: string | undefined,
    comentarioId: string,
    usuarioId: string,
    nuevoMensaje: string,
  ): Promise<ComentarioAsociado> {
    if (!Types.ObjectId.isValid(comentarioId)) {
      throw new BadRequestException(
        'el identificador del comentario no es valido',
      );
    }

    const textoLimpio = nuevoMensaje?.trim();
    if (!textoLimpio) {
      throw new BadRequestException('el mensaje del comentario es obligatorio');
    }

    await this.validarUsuarioActivo(usuarioId);

    const filtro: Record<string, any> = {
      activo: true,
      'comentarios._id': new Types.ObjectId(comentarioId),
    };

    if (publicacionId) {
      if (!Types.ObjectId.isValid(publicacionId)) {
        throw new BadRequestException(
          'el identificador de la publicacion no es valido',
        );
      }
      filtro._id = new Types.ObjectId(publicacionId);
    }

    const publicacion = await this.publicacionModel.findOne(filtro).exec();
    if (!publicacion) {
      throw new NotFoundException('el comentario o la publicacion no existen');
    }

    const comentario = publicacion.comentarios.find(
      (c) => String(c._id) === comentarioId,
    );
    if (!comentario) {
      throw new NotFoundException('el comentario no existe');
    }

    const autorId = String((comentario.usuario as any)?._id || comentario.usuario);
    if (autorId !== usuarioId) {
      throw new ForbiddenException(
        'solo el autor del comentario puede editarlo',
      );
    }

    comentario.mensaje = textoLimpio;
    comentario.modificado = true;
    await publicacion.save();
    await publicacion.populate('comentarios.usuario', CAMPOS_USUARIO_POPULATE);

    const actualizado = publicacion.comentarios.find(
      (c) => String(c._id) === comentarioId,
    )!;
    return actualizado;
  }

  async listarComentarios(
    publicacionId: string,
    opciones: { offset?: number; limit?: number } = {},
  ) {
    if (!Types.ObjectId.isValid(publicacionId)) {
      throw new BadRequestException(
        'el identificador de la publicacion no es valido',
      );
    }

    const publicacion = await this.publicacionModel
      .findOne({ _id: new Types.ObjectId(publicacionId), activo: true })
      .populate('comentarios.usuario', CAMPOS_USUARIO_POPULATE)
      .exec();

    if (!publicacion) {
      throw new NotFoundException('la publicacion no existe');
    }

    const ordenados = [...(publicacion.comentarios || [])].sort((a, b) => {
      const diffFecha =
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      if (diffFecha !== 0) {
        return diffFecha;
      }
      return String(b._id || '').localeCompare(String(a._id || ''));
    });

    const offset = Math.max(0, Number(opciones.offset) || 0);
    const limit = Math.max(1, Math.min(50, Number(opciones.limit) || 5));
    const total = ordenados.length;
    const comentarios = ordenados.slice(offset, offset + limit);

    return {
      comentarios,
      total,
      offset,
      limit,
      hayMas: offset + comentarios.length < total,
    };
  }
}
