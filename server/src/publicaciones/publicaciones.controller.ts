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
  Query,
  Req,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { PublicacionesService } from './publicaciones.service';
import { CloudinaryService } from '../cloudinary/cloudinary.service';
import { AuthService } from '../auth/auth.service';
import { CrearPublicacionDto } from './dto/crear-publicacion.dto';

@Controller('publicaciones')
export class PublicacionesController {
  constructor(
    private readonly publicacionesService: PublicacionesService,
    private readonly cloudinaryService: CloudinaryService,
    private readonly authService: AuthService,
  ) {}

  private async resolverUsuarioId(
    req: any,
    usuarioIdExplicito?: string,
  ): Promise<string> {
    const tieneHeaderAuth =
      req?.headers?.authorization ||
      req?.headers?.Authorization ||
      req?.headers?.['x-access-token'];

    if (tieneHeaderAuth) {
      const token = this.authService.extraerToken(req);
      const usuario = await this.authService.autorizar(token);
      return String(usuario._id);
    }

    if (usuarioIdExplicito) {
      return usuarioIdExplicito;
    }

    throw new BadRequestException('debes indicar el usuario o enviar un token');
  }

  @Post()
  @UseInterceptors(
    FileInterceptor('imagen', {
      storage: memoryStorage(),
      fileFilter: (req, file, cb) => {
        if (!file.mimetype.startsWith('image/')) {
          return cb(
            new BadRequestException(
              'el archivo adjunto debe ser una imagen valida',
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
    @Req() req: any,
    @Body() crearPublicacionDto: CrearPublicacionDto,
    @UploadedFile() archivo?: Express.Multer.File,
  ) {
    const usuarioId = await this.resolverUsuarioId(
      req,
      crearPublicacionDto.usuarioId,
    );

    await this.publicacionesService.validarUsuarioActivo(usuarioId);

    let imagenUrl: string | null = null;

    if (archivo) {
      imagenUrl = await this.cloudinaryService.subirImagen(
        archivo,
        'red_social/publicaciones',
      );
    }

    const publicacion = await this.publicacionesService.crear(
      {
        titulo: crearPublicacionDto.titulo,
        descripcion: crearPublicacionDto.descripcion,
        usuarioId,
      },
      imagenUrl,
    );

    return {
      mensaje: 'publicacion creada con exito',
      publicacion,
    };
  }

  @Get()
  async listar(
    @Query('ordenarPor') ordenarPor?: string,
    @Query('usuarioId') usuarioId?: string,
    @Query('offset') offset?: string,
    @Query('limit') limit?: string,
  ) {
    return this.publicacionesService.listar({
      ordenarPor,
      usuarioId,
      offset: offset !== undefined ? Number(offset) : 0,
      limit: limit !== undefined ? Number(limit) : 5,
    });
  }

  @Get(':id')
  async obtenerUna(@Param('id') id: string) {
    return this.publicacionesService.obtenerPorId(id);
  }

  @Delete(':id')
  async eliminar(
    @Req() req: any,
    @Param('id') id: string,
    @Query('usuarioId') usuarioIdQuery?: string,
    @Body('usuarioId') usuarioIdBody?: string,
  ) {
    const usuarioId = await this.resolverUsuarioId(
      req,
      usuarioIdQuery || usuarioIdBody,
    );
    return this.publicacionesService.eliminarLogico(id, usuarioId);
  }

  @Post(':id/like')
  @HttpCode(HttpStatus.OK)
  async darMeGusta(
    @Req() req: any,
    @Param('id') id: string,
    @Body('usuarioId') usuarioIdBody?: string,
  ) {
    const usuarioId = await this.resolverUsuarioId(req, usuarioIdBody);
    const publicacion = await this.publicacionesService.darMeGusta(
      id,
      usuarioId,
    );
    return {
      mensaje: 'me gusta registrado',
      publicacion,
    };
  }

  @Delete(':id/like')
  async quitarMeGusta(
    @Req() req: any,
    @Param('id') id: string,
    @Query('usuarioId') usuarioIdQuery?: string,
    @Body('usuarioId') usuarioIdBody?: string,
  ) {
    const usuarioId = await this.resolverUsuarioId(
      req,
      usuarioIdQuery || usuarioIdBody,
    );
    const publicacion = await this.publicacionesService.quitarMeGusta(
      id,
      usuarioId,
    );
    return {
      mensaje: 'me gusta eliminado',
      publicacion,
    };
  }
}
