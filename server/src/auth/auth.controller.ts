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

  // endpoint POST /auth/registro -> por defecto @Post devuelve 201 Created
  @Post('registro')
  @UseInterceptors(
    FileInterceptor('fotoPerfil', {
      // guardamos el archivo temporalmente en memoria ram para pasarselo a cloudinary
      storage: memoryStorage(),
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

    // subimos la imagen a cloudinary y obtenemos la url publica (https://res.cloudinary.com/...)
    const fotoPerfilUrl = await this.cloudinaryService.subirImagen(
      archivo,
      'red_social/perfiles',
    );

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
