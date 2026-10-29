import {
  BadRequestException,
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import * as fs from 'fs';
import { AuthService } from './auth.service';
import { RegistroDto } from './dto/registro.dto';
import { LoginDto } from './dto/login.dto';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  // endpoint POST /auth/registro -> por defecto @Post devuelve 201 Created
  @Post('registro')
  @UseInterceptors(
    FileInterceptor('fotoPerfil', {
      storage: diskStorage({
        destination: (req, file, cb) => {
          const rutaDestino = './uploads/perfiles';
          // si la carpeta no existe la creamos automaticamente
          if (!fs.existsSync(rutaDestino)) {
            fs.mkdirSync(rutaDestino, { recursive: true });
          }
          cb(null, rutaDestino);
        },
        filename: (req, file, cb) => {
          // generamos un nombre unico con timestamp y numero aleatorio
          const sufijoUnico = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
          const extension = extname(file.originalname);
          cb(null, `perfil-${sufijoUnico}${extension}`);
        },
      }),
      fileFilter: (req, file, cb) => {
        // solo aceptamos archivos que sean imagenes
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
        fileSize: 5 * 1024 * 1024, // limite de 5mb por foto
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

    // armamos la ruta publica que se va a guardar en mongodb
    const fotoPerfilUrl = `/uploads/perfiles/${archivo.filename}`;
    const usuarioCreado = await this.authService.registrar(
      registroDto,
      fotoPerfilUrl,
    );

    return {
      mensaje: 'usuario registrado con exito',
      usuario: usuarioCreado,
    };
  }

  // endpoint POST /auth/login -> forzamos 200 OK porque no crea un recurso nuevo
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(@Body() loginDto: LoginDto) {
    const usuario = await this.authService.login(loginDto);

    return {
      mensaje: 'inicio de sesion exitoso',
      usuario,
    };
  }
}

