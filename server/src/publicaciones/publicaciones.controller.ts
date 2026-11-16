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
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { PublicacionesService } from './publicaciones.service';
import { CloudinaryService } from '../cloudinary/cloudinary.service';
import { CrearPublicacionDto } from './dto/crear-publicacion.dto';

@Controller('publicaciones')
export class PublicacionesController {
  constructor(
    private readonly publicacionesService: PublicacionesService,
    private readonly cloudinaryService: CloudinaryService,
  ) {}

  // POST /publicaciones -> alta de publicacion con imagen opcional (201 Created)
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
        fileSize: 5 * 1024 * 1024, // hasta 5mb
      },
    }),
  )
  async crear(
    @Body() crearPublicacionDto: CrearPublicacionDto,
    @UploadedFile() archivo?: Express.Multer.File,
  ) {
    // validamos primero que el usuario exista y este activo para no subir imagenes huerfanas
    await this.publicacionesService.validarUsuarioActivo(
      crearPublicacionDto.usuarioId,
    );

    let imagenUrl: string | null = null;

    // si el usuario adjunto una imagen, la subimos a cloudinary
    if (archivo) {
      imagenUrl = await this.cloudinaryService.subirImagen(
        archivo,
        'red_social/publicaciones',
      );
    }

    const publicacion = await this.publicacionesService.crear(
      crearPublicacionDto,
      imagenUrl,
    );

    return {
      mensaje: 'publicacion creada con exito',
      publicacion,
    };
  }

  // GET /publicaciones -> listar con ordenamiento (fecha/likes), filtro por usuario y paginacion (offset/limit)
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

  // DELETE /publicaciones/:id -> baja logica (solo creador o administrador)
  @Delete(':id')
  async eliminar(
    @Param('id') id: string,
    @Query('usuarioId') usuarioIdQuery?: string,
    @Body('usuarioId') usuarioIdBody?: string,
  ) {
    const usuarioId = usuarioIdQuery || usuarioIdBody;
    if (!usuarioId) {
      throw new BadRequestException(
        'debes indicar el usuario que solicita eliminar',
      );
    }
    return this.publicacionesService.eliminarLogico(id, usuarioId);
  }

  // POST /publicaciones/:id/like -> dar un me gusta
  @Post(':id/like')
  @HttpCode(HttpStatus.OK)
  async darMeGusta(
    @Param('id') id: string,
    @Body('usuarioId') usuarioId: string,
  ) {
    if (!usuarioId) {
      throw new BadRequestException('debes indicar el usuario que da me gusta');
    }
    const publicacion = await this.publicacionesService.darMeGusta(
      id,
      usuarioId,
    );
    return {
      mensaje: 'me gusta registrado',
      publicacion,
    };
  }

  // DELETE /publicaciones/:id/like -> quitar el me gusta
  @Delete(':id/like')
  async quitarMeGusta(
    @Param('id') id: string,
    @Query('usuarioId') usuarioIdQuery?: string,
    @Body('usuarioId') usuarioIdBody?: string,
  ) {
    const usuarioId = usuarioIdQuery || usuarioIdBody;
    if (!usuarioId) {
      throw new BadRequestException(
        'debes indicar el usuario que quita el me gusta',
      );
    }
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
