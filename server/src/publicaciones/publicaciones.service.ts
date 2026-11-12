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
import { PerfilUsuario } from '../usuarios/schemas/usuario.schema';
import { CrearPublicacionDto } from './dto/crear-publicacion.dto';

@Injectable()
export class PublicacionesService {
  constructor(
    @InjectModel(Publicacion.name)
    private readonly publicacionModel: Model<PublicacionDocument>,
    private readonly usuariosService: UsuariosService,
  ) {}

  // 1. alta de publicacion (con imagen opcional)
  async crear(
    dto: CrearPublicacionDto,
    imagenUrl: string | null,
  ): Promise<PublicacionDocument> {
    const autor = await this.usuariosService.buscarPorId(dto.usuarioId);
    if (!autor || !autor.activo) {
      throw new BadRequestException('el usuario creador no es valido');
    }

    const nueva = new this.publicacionModel({
      titulo: dto.titulo.trim(),
      descripcion: dto.descripcion.trim(),
      imagenUrl,
      usuario: new Types.ObjectId(dto.usuarioId),
      likes: [],
      cantidadLikes: 0,
      activo: true,
    });

    const guardada = await nueva.save();
    return guardada.populate(
      'usuario',
      'nombre apellido nombreUsuario fotoPerfilUrl perfil',
    );
  }

  // 2. listar publicaciones activas con ordenamiento, filtro por usuario y paginacion
  async listar(opciones: {
    ordenarPor?: string;
    usuarioId?: string;
    offset?: number;
    limit?: number;
  }) {
    const filtro: Record<string, any> = { activo: true };

    if (opciones.usuarioId) {
      if (!Types.ObjectId.isValid(opciones.usuarioId)) {
        throw new BadRequestException('el id de usuario para filtrar no es valido');
      }
      filtro.usuario = new Types.ObjectId(opciones.usuarioId);
    }

    // por defecto ordenamos por fecha (mas recientes primero); si piden likes, por cantidadLikes
    const criterioOrden: Record<string, 1 | -1> =
      opciones.ordenarPor === 'likes'
        ? { cantidadLikes: -1, createdAt: -1 }
        : { createdAt: -1 };

    const offset = Math.max(0, Number(opciones.offset) || 0);
    const limit = Math.max(1, Math.min(50, Number(opciones.limit) || 5));

    const [publicaciones, total] = await Promise.all([
      this.publicacionModel
        .find(filtro)
        .sort(criterioOrden)
        .skip(offset)
        .limit(limit)
        .populate('usuario', 'nombre apellido nombreUsuario fotoPerfilUrl perfil')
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
    if (!Types.ObjectId.isValid(publicacionId) || !Types.ObjectId.isValid(usuarioId)) {
      throw new BadRequestException('los identificadores enviados no son validos');
    }

    const publicacion = await this.publicacionModel.findById(publicacionId).exec();
    if (!publicacion || !publicacion.activo) {
      throw new NotFoundException('la publicacion no existe o ya fue eliminada');
    }

    const solicitante = await this.usuariosService.buscarPorId(usuarioId);
    if (!solicitante) {
      throw new BadRequestException('el usuario solicitante no existe');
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

  // 4. dar me gusta (un usuario solo puede dar un me gusta por publicacion)
  async darMeGusta(
    publicacionId: string,
    usuarioId: string,
  ): Promise<PublicacionDocument> {
    if (!Types.ObjectId.isValid(publicacionId) || !Types.ObjectId.isValid(usuarioId)) {
      throw new BadRequestException('los identificadores enviados no son validos');
    }

    const publicacion = await this.publicacionModel.findById(publicacionId).exec();
    if (!publicacion || !publicacion.activo) {
      throw new NotFoundException('la publicacion no existe');
    }

    const yaDioLike = publicacion.likes.some(
      (id) => id.toString() === usuarioId,
    );
    if (yaDioLike) {
      throw new BadRequestException('ya diste me gusta a esta publicacion');
    }

    publicacion.likes.push(new Types.ObjectId(usuarioId));
    publicacion.cantidadLikes = publicacion.likes.length;
    await publicacion.save();

    return publicacion.populate(
      'usuario',
      'nombre apellido nombreUsuario fotoPerfilUrl perfil',
    );
  }

  // 5. quitar me gusta (solo si el usuario lo habia realizado antes)
  async quitarMeGusta(
    publicacionId: string,
    usuarioId: string,
  ): Promise<PublicacionDocument> {
    if (!Types.ObjectId.isValid(publicacionId) || !Types.ObjectId.isValid(usuarioId)) {
      throw new BadRequestException('los identificadores enviados no son validos');
    }

    const publicacion = await this.publicacionModel.findById(publicacionId).exec();
    if (!publicacion || !publicacion.activo) {
      throw new NotFoundException('la publicacion no existe');
    }

    const indice = publicacion.likes.findIndex(
      (id) => id.toString() === usuarioId,
    );
    if (indice === -1) {
      throw new BadRequestException(
        'no podes quitar el me gusta porque no habias reaccionado antes',
      );
    }

    publicacion.likes.splice(indice, 1);
    publicacion.cantidadLikes = publicacion.likes.length;
    await publicacion.save();

    return publicacion.populate(
      'usuario',
      'nombre apellido nombreUsuario fotoPerfilUrl perfil',
    );
  }
}
