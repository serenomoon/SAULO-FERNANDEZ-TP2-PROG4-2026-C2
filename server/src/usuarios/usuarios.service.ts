import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Usuario, UsuarioDocument } from './schemas/usuario.schema';

@Injectable()
export class UsuariosService {
  constructor(
    // inyectamos el modelo de mongoose para poder hacer consultas en la coleccion
    @InjectModel(Usuario.name)
    private readonly usuarioModel: Model<UsuarioDocument>,
  ) {}

  // guarda un nuevo usuario en la base de datos
  async crear(datos: Partial<Usuario>): Promise<UsuarioDocument> {
    const nuevoUsuario = new this.usuarioModel(datos);
    return nuevoUsuario.save();
  }

  // busca un usuario por su correo
  async buscarPorCorreo(correo: string): Promise<UsuarioDocument | null> {
    return this.usuarioModel.findOne({ correo: correo.toLowerCase().trim() }).exec();
  }

  // busca un usuario por su nombre de usuario
  async buscarPorNombreUsuario(nombreUsuario: string): Promise<UsuarioDocument | null> {
    return this.usuarioModel
      .findOne({ nombreUsuario: nombreUsuario.toLowerCase().trim() })
      .exec();
  }

  // busca tanto por correo o por nombre de usuario (util para el login)
  async buscarPorIdentificador(identificador: string): Promise<UsuarioDocument | null> {
    const limpio = identificador.toLowerCase().trim();
    return this.usuarioModel
      .findOne({
        $or: [{ correo: limpio }, { nombreUsuario: limpio }],
      })
      .exec();
  }

  // busca por id de mongo
  async buscarPorId(id: string): Promise<UsuarioDocument | null> {
    return this.usuarioModel.findById(id).exec();
  }
}
