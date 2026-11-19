import {
  CanActivate,
  ExecutionContext,
  Injectable,
} from '@nestjs/common';
import { AuthService } from '../auth.service';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly authService: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const token = this.authService.extraerToken(
      request,
      request.body?.token || request.query?.token,
    );
    const usuario = await this.authService.autorizar(token);
    request.usuario = usuario;
    return true;
  }
}
