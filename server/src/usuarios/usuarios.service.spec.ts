import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import { describe, expect, it, vi } from 'vitest';
import { UsuariosService } from './usuarios.service';
import { AdminGuard } from '../auth/guards/admin.guard';
import { PerfilUsuario } from './schemas/usuario.schema';

describe('UsuariosService & AdminGuard', () => {
  it('AdminGuard permite acceso a administradores y bloquea usuarios comunes con 403', () => {
    const guard = new AdminGuard();

    const ctxAdmin = {
      switchToHttp: () => ({
        getRequest: () => ({
          usuario: { perfil: PerfilUsuario.ADMINISTRADOR },
        }),
      }),
    } as any;

    const ctxUser = {
      switchToHttp: () => ({
        getRequest: () => ({
          usuario: { perfil: PerfilUsuario.USUARIO },
        }),
      }),
    } as any;

    expect(guard.canActivate(ctxAdmin)).toBe(true);
    expect(() => guard.canActivate(ctxUser)).toThrow(ForbiddenException);
  });

  it('deshabilitar impide deshabilitar la propia cuenta', async () => {
    const mockModel = { findById: vi.fn() } as any;
    const service = new UsuariosService(mockModel);
    const id = new Types.ObjectId().toHexString();

    await expect(service.deshabilitar(id, id)).rejects.toThrow(
      BadRequestException,
    );
  });

  it('deshabilitar y habilitar actualizan activo y lanzan 404 si no existe', async () => {
    const id = new Types.ObjectId().toHexString();
    const saveMock = vi.fn().mockImplementation(function (this: any) {
      return Promise.resolve(this);
    });
    const fakeUser: any = { _id: id, activo: true, save: saveMock };

    const mockModel = {
      findById: vi.fn().mockReturnValue({
        exec: vi.fn().mockResolvedValue(fakeUser),
      }),
    } as any;

    const service = new UsuariosService(mockModel);

    const deshabilitado = await service.deshabilitar(id);
    expect(deshabilitado.activo).toBe(false);

    const habilitado = await service.habilitar(id);
    expect(habilitado.activo).toBe(true);

    mockModel.findById.mockReturnValue({
      exec: vi.fn().mockResolvedValue(null),
    });

    await expect(service.habilitar(id)).rejects.toThrow(NotFoundException);
  });
});
