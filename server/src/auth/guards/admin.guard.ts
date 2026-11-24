import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { PerfilUsuario } from '../../usuarios/schemas/usuario.schema';

@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const usuario = request?.usuario;

    if (!usuario || usuario.perfil !== PerfilUsuario.ADMINISTRADOR) {
      throw new ForbiddenException(
        'acceso restringido unicamente a administradores',
      );
    }

    return true;
  }
}
