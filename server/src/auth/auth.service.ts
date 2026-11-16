import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { UsuariosService } from '../usuarios/usuarios.service';
import {
  PerfilUsuario,
  UsuarioDocument,
} from '../usuarios/schemas/usuario.schema';
import { RegistroDto } from './dto/registro.dto';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    // inyectamos el servicio de usuarios para consultar y guardar en mongo
    private readonly usuariosService: UsuariosService,
  ) {}

  // valida que el correo y el nombre de usuario esten libres antes de subir la imagen a cloudinary
  async validarDisponibilidad(
    correo: string,
    nombreUsuario: string,
  ): Promise<void> {
    const existeCorreo = await this.usuariosService.buscarPorCorreo(correo);
    if (existeCorreo) {
      throw new BadRequestException('el correo ingresado ya esta registrado');
    }

    const existeUsuario =
      await this.usuariosService.buscarPorNombreUsuario(nombreUsuario);
    if (existeUsuario) {
      throw new BadRequestException(
        'el nombre de usuario elegido ya esta en uso',
      );
    }
  }

  // logica de negocio para registrar un usuario nuevo (fija el perfil como 'usuario')
  async registrar(
    registroDto: RegistroDto,
    fotoPerfilUrl: string,
  ): Promise<UsuarioDocument> {
    await this.validarDisponibilidad(
      registroDto.correo,
      registroDto.nombreUsuario,
    );

    // encriptamos la contrasena con bcrypt (10 rondas de sal)
    const passwordHasheada = await bcrypt.hash(registroDto.password, 10);

    // en el registro publico el perfil queda fijo como 'usuario' por seguridad
    const nuevoUsuario = await this.usuariosService.crear({
      nombre: registroDto.nombre.trim(),
      apellido: registroDto.apellido.trim(),
      correo: registroDto.correo.toLowerCase().trim(),
      nombreUsuario: registroDto.nombreUsuario.toLowerCase().trim(),
      password: passwordHasheada,
      fechaNacimiento: new Date(registroDto.fechaNacimiento),
      descripcionBreve: registroDto.descripcionBreve.trim(),
      fotoPerfilUrl,
      perfil: PerfilUsuario.USUARIO,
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
