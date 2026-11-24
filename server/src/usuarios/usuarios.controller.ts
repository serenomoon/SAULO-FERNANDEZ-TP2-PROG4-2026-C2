import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import * as bcrypt from 'bcrypt';
import { UsuariosService } from './usuarios.service';
import { CloudinaryService } from '../cloudinary/cloudinary.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AdminGuard } from '../auth/guards/admin.guard';
import { PerfilUsuario } from './schemas/usuario.schema';
import { CrearUsuarioAdminDto } from './dto/crear-usuario-admin.dto';

@Controller('usuarios')
@UseGuards(JwtAuthGuard, AdminGuard)
export class UsuariosController {
  constructor(
    private readonly usuariosService: UsuariosService,
    private readonly cloudinaryService: CloudinaryService,
  ) {}

  @Get()
  async listar() {
    const usuarios = await this.usuariosService.listarTodos();
    return { usuarios };
  }

  @Post()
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
  async crear(
    @Body() dto: CrearUsuarioAdminDto,
    @UploadedFile() archivo: Express.Multer.File,
  ) {
    if (!archivo) {
      throw new BadRequestException('la imagen de perfil es obligatoria');
    }

    const existeCorreo = await this.usuariosService.buscarPorCorreo(dto.correo);
    if (existeCorreo) {
      throw new BadRequestException('el correo ingresado ya esta registrado');
    }

    const existeUsuario = await this.usuariosService.buscarPorNombreUsuario(
      dto.nombreUsuario,
    );
    if (existeUsuario) {
      throw new BadRequestException(
        'el nombre de usuario elegido ya esta en uso',
      );
    }

    const fotoPerfilUrl = await this.cloudinaryService.subirImagen(
      archivo,
      'red_social/perfiles',
    );

    const passwordHasheada = await bcrypt.hash(dto.password, 10);

    const usuario = await this.usuariosService.crear({
      nombre: dto.nombre.trim(),
      apellido: dto.apellido.trim(),
      correo: dto.correo.toLowerCase().trim(),
      nombreUsuario: dto.nombreUsuario.toLowerCase().trim(),
      password: passwordHasheada,
      fechaNacimiento: new Date(dto.fechaNacimiento),
      descripcionBreve: dto.descripcionBreve.trim(),
      fotoPerfilUrl,
      perfil: dto.perfil || PerfilUsuario.USUARIO,
      activo: true,
    });

    return {
      mensaje: 'usuario creado con exito',
      usuario,
    };
  }

  @Delete(':id')
  async deshabilitar(@Param('id') id: string, @Req() req: any) {
    const adminId = req?.usuario?._id ? String(req.usuario._id) : undefined;
    const usuario = await this.usuariosService.deshabilitar(id, adminId);
    return {
      mensaje: 'usuario deshabilitado con exito',
      usuario,
    };
  }

  @Post(':id/habilitar')
  @HttpCode(HttpStatus.OK)
  async habilitar(@Param('id') id: string) {
    const usuario = await this.usuariosService.habilitar(id);
    return {
      mensaje: 'usuario habilitado con exito',
      usuario,
    };
  }

  @Post(':id')
  @HttpCode(HttpStatus.OK)
  async habilitarDirecto(@Param('id') id: string) {
    const usuario = await this.usuariosService.habilitar(id);
    return {
      mensaje: 'usuario habilitado con exito',
      usuario,
    };
  }
}
