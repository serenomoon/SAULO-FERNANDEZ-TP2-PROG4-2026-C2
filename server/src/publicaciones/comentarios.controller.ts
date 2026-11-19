import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Post,
  Put,
  Query,
  Req,
} from '@nestjs/common';
import { PublicacionesService } from './publicaciones.service';
import { AuthService } from '../auth/auth.service';
import { CrearComentarioDto } from './dto/crear-comentario.dto';
import { EditarComentarioDto } from './dto/editar-comentario.dto';

@Controller()
export class ComentariosController {
  constructor(
    private readonly publicacionesService: PublicacionesService,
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

  @Get('publicaciones/:publicacionId/comentarios')
  async listarPorPublicacion(
    @Param('publicacionId') publicacionId: string,
    @Query('offset') offset?: string,
    @Query('limit') limit?: string,
  ) {
    return this.publicacionesService.listarComentarios(publicacionId, {
      offset: offset !== undefined ? Number(offset) : 0,
      limit: limit !== undefined ? Number(limit) : 5,
    });
  }

  @Get('comentarios')
  async listarPorQuery(
    @Query('publicacionId') publicacionId: string,
    @Query('offset') offset?: string,
    @Query('limit') limit?: string,
  ) {
    if (!publicacionId) {
      throw new BadRequestException('debes indicar el id de la publicacion');
    }
    return this.publicacionesService.listarComentarios(publicacionId, {
      offset: offset !== undefined ? Number(offset) : 0,
      limit: limit !== undefined ? Number(limit) : 5,
    });
  }

  @Post('publicaciones/:publicacionId/comentarios')
  async agregarEnPublicacion(
    @Req() req: any,
    @Param('publicacionId') publicacionId: string,
    @Body() dto: CrearComentarioDto,
  ) {
    const usuarioId = await this.resolverUsuarioId(req, dto.usuarioId);
    const comentario = await this.publicacionesService.agregarComentario(
      publicacionId,
      usuarioId,
      dto.mensaje,
    );

    return {
      mensaje: 'comentario agregado con exito',
      comentario,
    };
  }

  @Post('comentarios')
  async agregarDirecto(@Req() req: any, @Body() dto: CrearComentarioDto) {
    if (!dto.publicacionId) {
      throw new BadRequestException('debes indicar el id de la publicacion');
    }
    const usuarioId = await this.resolverUsuarioId(req, dto.usuarioId);
    const comentario = await this.publicacionesService.agregarComentario(
      dto.publicacionId,
      usuarioId,
      dto.mensaje,
    );

    return {
      mensaje: 'comentario agregado con exito',
      comentario,
    };
  }

  @Put('publicaciones/:publicacionId/comentarios/:comentarioId')
  async editarEnPublicacion(
    @Req() req: any,
    @Param('publicacionId') publicacionId: string,
    @Param('comentarioId') comentarioId: string,
    @Body() dto: EditarComentarioDto,
  ) {
    const usuarioId = await this.resolverUsuarioId(req, dto.usuarioId);
    const comentario = await this.publicacionesService.editarComentario(
      publicacionId,
      comentarioId,
      usuarioId,
      dto.mensaje,
    );

    return {
      mensaje: 'comentario modificado con exito',
      comentario,
    };
  }

  @Put('comentarios/:comentarioId')
  async editarDirecto(
    @Req() req: any,
    @Param('comentarioId') comentarioId: string,
    @Body() dto: EditarComentarioDto,
  ) {
    const usuarioId = await this.resolverUsuarioId(req, dto.usuarioId);
    const comentario = await this.publicacionesService.editarComentario(
      undefined,
      comentarioId,
      usuarioId,
      dto.mensaje,
    );

    return {
      mensaje: 'comentario modificado con exito',
      comentario,
    };
  }
}
