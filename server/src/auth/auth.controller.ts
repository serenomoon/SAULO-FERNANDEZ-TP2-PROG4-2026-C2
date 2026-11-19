import {
  BadRequestException,
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { AuthService } from './auth.service';
import { CloudinaryService } from '../cloudinary/cloudinary.service';
import { RegistroDto } from './dto/registro.dto';
import { LoginDto } from './dto/login.dto';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly cloudinaryService: CloudinaryService,
  ) {}

  @Post('registro')
  @UseInterceptors(
    FileInterceptor('fotoPerfil', {
      storage: memoryStorage(),
      fileFilter: (req, file, cb) => {
        if (!file.mimetype.startsWith('image/')) {
          return cb(
            new BadRequestException(
              'el archivo subido debe ser una imagen valida',
            ),
            false,
          );
        }
        cb(null, true);
      },
      limits: {
        fileSize: 5 * 1024 * 1024,
      },
    }),
  )
  async registrar(
    @Body() registroDto: RegistroDto,
    @UploadedFile() archivo: Express.Multer.File,
  ) {
    if (!archivo) {
      throw new BadRequestException('la imagen de perfil es obligatoria');
    }

    await this.authService.validarDisponibilidad(
      registroDto.correo,
      registroDto.nombreUsuario,
    );

    const fotoPerfilUrl = await this.cloudinaryService.subirImagen(
      archivo,
      'red_social/perfiles',
    );

    const usuarioCreado = await this.authService.registrar(
      registroDto,
      fotoPerfilUrl,
    );
    const token = await this.authService.generarToken(usuarioCreado);

    return {
      mensaje: 'usuario registrado con exito',
      usuario: usuarioCreado,
      token,
      access_token: token,
    };
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(@Body() loginDto: LoginDto) {
    const usuario = await this.authService.login(loginDto);
    const token = await this.authService.generarToken(usuario);

    return {
      mensaje: 'inicio de sesion exitoso',
      usuario,
      token,
      access_token: token,
    };
  }

  @Post('autorizar')
  @HttpCode(HttpStatus.OK)
  async autorizar(@Req() req: any, @Body('token') bodyToken?: string) {
    const token = this.authService.extraerToken(req, bodyToken);
    const usuario = await this.authService.autorizar(token);

    return {
      valido: true,
      usuario,
    };
  }

  @Post('refrescar')
  @HttpCode(HttpStatus.OK)
  async refrescar(@Req() req: any, @Body('token') bodyToken?: string) {
    const token = this.authService.extraerToken(req, bodyToken);
    const resultado = await this.authService.refrescar(token);

    return {
      mensaje: 'token refrescado con exito',
      token: resultado.token,
      access_token: resultado.token,
      usuario: resultado.usuario,
    };
  }
}
