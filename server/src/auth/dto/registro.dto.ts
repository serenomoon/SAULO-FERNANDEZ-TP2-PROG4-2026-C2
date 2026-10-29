import {
  IsDateString,
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MinLength,
} from 'class-validator';

// DTO : Data transfer object | objeto de transferencia de datos
// molde de validacion para los datos que llegan en el registro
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

  // la consigna pide minimo 8 caracteres, al menos 1 mayuscula y 1 numero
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

  // opcional, por defecto en el schema es 'usuario'
  @IsOptional()
  @IsIn(['usuario', 'administrador'], {
    message: 'el perfil debe ser usuario o administrador',
  })
  perfil?: string;
}

