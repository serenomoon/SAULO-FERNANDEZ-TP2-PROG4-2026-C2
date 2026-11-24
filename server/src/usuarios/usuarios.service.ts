import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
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
}
