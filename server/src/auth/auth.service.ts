import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { UsuariosService } from '../usuarios/usuarios.service';
import { PerfilUsuario, UsuarioDocument } from '../usuarios/schemas/usuario.schema';
import { RegistroDto } from './dto/registro.dto';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    // inyectamos el servicio de usuarios para consultar y guardar en mongo
    private readonly usuariosService: UsuariosService,
  ) {}

  // logica de negocio para registrar un usuario nuevo
  async registrar(
    registroDto: RegistroDto,
    fotoPerfilUrl: string,
  ): Promise<UsuarioDocument> {
    // 1. verificamos que el correo no este en uso
    const existeCorreo = await this.usuariosService.buscarPorCorreo(
      registroDto.correo,
    );
    if (existeCorreo) {
      throw new BadRequestException('el correo ingresado ya esta registrado');
    }

    // 2. verificamos que el nombre de usuario no este en uso
    const existeUsuario = await this.usuariosService.buscarPorNombreUsuario(
      registroDto.nombreUsuario,
    );
    if (existeUsuario) {
      throw new BadRequestException(
        'el nombre de usuario elegido ya esta en uso',
      );
    }

    // 3. encriptamos la contrasena con bcrypt (10 rondas de sal)
    const passwordHasheada = await bcrypt.hash(registroDto.password, 10);

    // 4. guardamos el usuario en la base de datos
    const nuevoUsuario = await this.usuariosService.crear({
      nombre: registroDto.nombre,
      apellido: registroDto.apellido,
      correo: registroDto.correo.toLowerCase().trim(),
      nombreUsuario: registroDto.nombreUsuario.toLowerCase().trim(),
      password: passwordHasheada,
      fechaNacimiento: new Date(registroDto.fechaNacimiento),
      descripcionBreve: registroDto.descripcionBreve,
      fotoPerfilUrl,
      perfil: (registroDto.perfil as PerfilUsuario) || PerfilUsuario.USUARIO,
    });

    return nuevoUsuario;
  }

  // logica de negocio para iniciar sesion con correo o nombre de usuario
  async login(loginDto: LoginDto): Promise<UsuarioDocument> {
    // 1. buscamos si existe alguien con ese correo o nombre de usuario
    const usuario = await this.usuariosService.buscarPorIdentificador(
      loginDto.identificador,
    );

    if (!usuario) {
      throw new UnauthorizedException('credenciales incorrectas');
    }

    // 2. verificamos si la cuenta esta activa (soporte de baja logica)
    if (!usuario.activo) {
      throw new UnauthorizedException('esta cuenta se encuentra deshabilitada');
    }

    // 3. comparamos la contrasena en texto plano contra el hash guardado en mongo
    const passwordValida = await bcrypt.compare(
      loginDto.password,
      usuario.password,
    );

    if (!passwordValida) {
      throw new UnauthorizedException('credenciales incorrectas');
    }

    return usuario;
  }
}

