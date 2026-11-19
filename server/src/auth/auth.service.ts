import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { UsuariosService } from '../usuarios/usuarios.service';
import {
  PerfilUsuario,
  UsuarioDocument,
} from '../usuarios/schemas/usuario.schema';
import { RegistroDto } from './dto/registro.dto';
import { LoginDto } from './dto/login.dto';

export interface PayloadJwt {
  sub: string;
  uuid: string;
  id: string;
  correo: string;
  nombreUsuario: string;
  perfil: PerfilUsuario;
  rol: PerfilUsuario;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly usuariosService: UsuariosService,
    private readonly jwtService: JwtService,
  ) {}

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

  async generarToken(usuario: UsuarioDocument): Promise<string> {
    const idStr = String(usuario._id);
    const payload: PayloadJwt = {
      sub: idStr,
      uuid: idStr,
      id: idStr,
      correo: usuario.correo,
      nombreUsuario: usuario.nombreUsuario,
      perfil: usuario.perfil,
      rol: usuario.perfil,
    };

    return this.jwtService.signAsync(payload, {
      expiresIn: '15m',
    });
  }

  async registrar(
    registroDto: RegistroDto,
    fotoPerfilUrl: string,
  ): Promise<UsuarioDocument> {
    await this.validarDisponibilidad(
      registroDto.correo,
      registroDto.nombreUsuario,
    );

    const passwordHasheada = await bcrypt.hash(registroDto.password, 10);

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

  async login(loginDto: LoginDto): Promise<UsuarioDocument> {
    const usuario = await this.usuariosService.buscarPorIdentificador(
      loginDto.identificador,
    );

    if (!usuario) {
      throw new UnauthorizedException('credenciales incorrectas');
    }

    if (!usuario.activo) {
      throw new UnauthorizedException('esta cuenta se encuentra deshabilitada');
    }

    const passwordValida = await bcrypt.compare(
      loginDto.password,
      usuario.password,
    );

    if (!passwordValida) {
      throw new UnauthorizedException('credenciales incorrectas');
    }

    return usuario;
  }

  extraerToken(req?: any, bodyToken?: string): string {
    if (bodyToken && typeof bodyToken === 'string') {
      return bodyToken.replace(/^Bearer\s+/i, '').trim();
    }

    const authHeader = req?.headers?.authorization || req?.headers?.Authorization;
    if (typeof authHeader === 'string' && authHeader.trim().length > 0) {
      return authHeader.replace(/^Bearer\s+/i, '').trim();
    }

    const xToken = req?.headers?.['x-access-token'];
    if (typeof xToken === 'string' && xToken.trim().length > 0) {
      return xToken.trim();
    }

    const cookieHeader = req?.headers?.cookie;
    if (typeof cookieHeader === 'string') {
      const match = cookieHeader.match(/(?:^|;\s*)(?:token|jwt)=([^;]+)/);
      if (match?.[1]) {
        return decodeURIComponent(match[1]);
      }
    }

    throw new UnauthorizedException('token no proporcionado');
  }

  async autorizar(token: string): Promise<UsuarioDocument> {
    if (!token) {
      throw new UnauthorizedException('token no proporcionado');
    }

    let payload: PayloadJwt;
    try {
      payload = await this.jwtService.verifyAsync<PayloadJwt>(token);
    } catch {
      throw new UnauthorizedException('token invalido o vencido');
    }

    const userId = payload.sub || payload.uuid || payload.id;
    if (!userId) {
      throw new UnauthorizedException('token invalido');
    }

    const usuario = await this.usuariosService.buscarPorId(userId);
    if (!usuario || !usuario.activo) {
      throw new UnauthorizedException('usuario no autorizado o deshabilitado');
    }

    return usuario;
  }

  async refrescar(token: string): Promise<{
    token: string;
    usuario: UsuarioDocument;
  }> {
    const usuario = await this.autorizar(token);
    const nuevoToken = await this.generarToken(usuario);
    return {
      token: nuevoToken,
      usuario,
    };
  }
}
