import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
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

  // verifica que el id sea valido y pertenezca a un usuario existente y activo en mongo
  async validarUsuarioActivo(usuarioId: string): Promise<UsuarioDocument> {
    if (!Types.ObjectId.isValid(usuarioId)) {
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

  // 1. alta de publicacion (con imagen opcional)
  async crear(
    dto: CrearPublicacionDto,
    imagenUrl: string | null,
  ): Promise<PublicacionDocument> {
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

  // 2. listar publicaciones activas con ordenamiento estable (_id como desempate), filtro por usuario y paginacion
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

    // incluimos _id: -1 como criterio de desempate para garantizar paginas disjuntas y orden estable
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

  // 3. baja logica: solo permitida al creador de la publicacion o a un administrador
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

  // 4. dar me gusta de forma atomica con $addToSet e $inc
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

    // actualizacion atomica solo si la publicacion esta activa y el usuario no estaba en likes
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
        { new: true },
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

  // 5. quitar me gusta de forma atomica con $pull e $inc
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

    // actualizacion atomica solo si la publicacion esta activa y el usuario ya estaba en likes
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
        { new: true },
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
}
