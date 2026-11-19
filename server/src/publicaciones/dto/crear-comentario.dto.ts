import {
  IsMongoId,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export class CrearComentarioDto {
  @IsString({ message: 'el comentario debe ser un texto' })
  @IsNotEmpty({ message: 'el mensaje del comentario es obligatorio' })
  @MaxLength(500, {
    message: 'el comentario no puede superar los 500 caracteres',
  })
  mensaje: string;

  @IsOptional()
  @IsMongoId({ message: 'el id de usuario no tiene un formato valido' })
  usuarioId?: string;

  @IsOptional()
  @IsMongoId({ message: 'el id de la publicacion no tiene un formato valido' })
  publicacionId?: string;
}
