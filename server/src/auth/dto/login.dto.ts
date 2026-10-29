import { IsNotEmpty, IsString } from 'class-validator';

// molde de validacion para el inicio de sesion (acepta correo o nombre de usuario)
export class LoginDto {
  @IsString({ message: 'el usuario o correo debe ser un texto' })
  @IsNotEmpty({ message: 'debes ingresar tu correo o nombre de usuario' })
  identificador: string;

  @IsString({ message: 'la contrasena debe ser un texto' })
  @IsNotEmpty({ message: 'debes ingresar tu contrasena' })
  password: string;
}

