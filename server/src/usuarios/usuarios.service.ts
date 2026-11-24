import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Usuario, UsuarioDocument } from './schemas/usuario.schema';

@Injectable()
export class UsuariosService {
  constructor(
    @InjectModel(Usuario.name)
    private readonly usuarioModel: Model<UsuarioDocument>,
  ) {}

  async crear(datos: Partial<Usuario>): Promise<UsuarioDocument> {
    const nuevoUsuario = new this.usuarioModel(datos);
    return nuevoUsuario.save();
  }

  async listarTodos(): Promise<UsuarioDocument[]> {
    return this.usuarioModel.find().sort({ createdAt: -1 }).exec();
  }

  async buscarPorCorreo(correo: string): Promise<UsuarioDocument | null> {
    return this.usuarioModel
      .findOne({ correo: correo.toLowerCase().trim() })
      .exec();
  }

  async buscarPorNombreUsuario(
    nombreUsuario: string,
  ): Promise<UsuarioDocument | null> {
    return this.usuarioModel
      .findOne({ nombreUsuario: nombreUsuario.toLowerCase().trim() })
      .exec();
  }

  async buscarPorIdentificador(
    identificador: string,
  ): Promise<UsuarioDocument | null> {
    const limpio = identificador.toLowerCase().trim();
    return this.usuarioModel
      .findOne({
        $or: [{ correo: limpio }, { nombreUsuario: limpio }],
      })
      .exec();
  }

  async buscarPorId(id: string): Promise<UsuarioDocument | null> {
    return this.usuarioModel.findById(id).exec();
  }

  async deshabilitar(
    id: string,
    adminSolicitanteId?: string,
  ): Promise<UsuarioDocument> {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('el identificador del usuario no es valido');
    }

    if (adminSolicitanteId && adminSolicitanteId === id) {
      throw new BadRequestException(
        'no podes deshabilitar tu propia cuenta de administrador',
      );
    }

    const usuario = await this.usuarioModel.findById(id).exec();
    if (!usuario) {
      throw new NotFoundException('el usuario no existe');
    }

    usuario.activo = false;
    return usuario.save();
  }

  async habilitar(id: string): Promise<UsuarioDocument> {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('el identificador del usuario no es valido');
    }

    const usuario = await this.usuarioModel.findById(id).exec();
    if (!usuario) {
      throw new NotFoundException('el usuario no existe');
    }

    usuario.activo = true;
    return usuario.save();
  }
}
