import {
  IsDateString,
  IsEmail,
  IsNotEmpty,
  IsString,
  Matches,
  MinLength,
} from 'class-validator';

export class RegistroDto {
  @IsString({ message: 'el nombre debe ser un texto' })
  @IsNotEmpty({ message: 'el nombre es obligatorio' })
  nombre: string;

  @IsString({ message: 'el apellido debe ser un texto' })
  @IsNotEmpty({ message: 'el apellido es obligatorio' })
  apellido: string;

  @IsEmail({}, { message: 'el formato del correo no es valido' })
  @IsNotEmpty({ message: 'el correo es obligatorio' })
  correo: string;

  @IsString({ message: 'el nombre de usuario debe ser un texto' })
  @IsNotEmpty({ message: 'el nombre de usuario es obligatorio' })
  nombreUsuario: string;

  @IsString()
  @MinLength(8, { message: 'la contrasena debe tener al menos 8 caracteres' })
  @Matches(/^(?=.*[A-Z])(?=.*\d).+$/, {
    message:
      'la contrasena debe contener al menos una letra mayuscula y un numero',
  })
  password: string;

  @IsDateString(
    {},
    { message: 'la fecha de nacimiento debe tener un formato de fecha valido' },
  )
  @IsNotEmpty({ message: 'la fecha de nacimiento es obligatoria' })
  fechaNacimiento: string;

  @IsString({ message: 'la descripcion breve debe ser un texto' })
  @IsNotEmpty({ message: 'la descripcion breve es obligatoria' })
  descripcionBreve: string;
}
