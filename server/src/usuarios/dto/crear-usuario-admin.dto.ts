import { IsEnum, IsOptional } from 'class-validator';
import { RegistroDto } from '../../auth/dto/registro.dto';
import { PerfilUsuario } from '../schemas/usuario.schema';

export class CrearUsuarioAdminDto extends RegistroDto {
  @IsOptional()
  @IsEnum(PerfilUsuario, {
    message: 'el perfil debe ser usuario o administrador',
  })
  perfil?: PerfilUsuario;
}
