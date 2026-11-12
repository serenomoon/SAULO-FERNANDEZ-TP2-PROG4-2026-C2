import { IsMongoId, IsNotEmpty, IsString, MaxLength } from 'class-validator';

// molde de validacion para crear una nueva publicacion
export class CrearPublicacionDto {
  @IsString({ message: 'el titulo debe ser un texto' })
  @IsNotEmpty({ message: 'el titulo es obligatorio' })
  @MaxLength(120, { message: 'el titulo no puede superar los 120 caracteres' })
  titulo: string;

  @IsString({ message: 'la descripcion debe ser un texto' })
  @IsNotEmpty({ message: 'la descripcion es obligatoria' })
  @MaxLength(1000, {
    message: 'la descripcion no puede superar los 1000 caracteres',
  })
  descripcion: string;

  @IsMongoId({ message: 'el id de usuario no tiene un formato valido' })
  @IsNotEmpty({ message: 'el usuario creador es obligatorio' })
  usuarioId: string;
}
