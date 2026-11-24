import { BadRequestException } from '@nestjs/common';
import { Types } from 'mongoose';
import { describe, expect, it, vi } from 'vitest';
import { EstadisticasService } from './estadisticas.service';

describe('EstadisticasService', () => {
  it('rechaza rango de fechas invertido con 400', async () => {
    const mockModel = {} as any;
    const service = new EstadisticasService(mockModel);

    await expect(
      service.publicacionesPorUsuario('2026-12-10', '2026-12-01'),
    ).rejects.toThrow(BadRequestException);
  });

  it('agrupa publicaciones por usuario correctamente', async () => {
    const u1 = new Types.ObjectId();
    const u2 = new Types.ObjectId();

    const pubs = [
      { usuario: { _id: u1, nombre: 'Fingolfin', apellido: 'Noldor', nombreUsuario: 'fingolfin' } },
      { usuario: { _id: u1, nombre: 'Fingolfin', apellido: 'Noldor', nombreUsuario: 'fingolfin' } },
      { usuario: { _id: u2, nombre: 'Turgon', apellido: 'Gondolin', nombreUsuario: 'turgon' } },
    ];

    const mockModel = {
      find: vi.fn().mockReturnValue({
        populate: vi.fn().mockReturnValue({
          exec: vi.fn().mockResolvedValue(pubs),
        }),
      }),
    } as any;

    const service = new EstadisticasService(mockModel);
    const res = await service.publicacionesPorUsuario('2026-01-01', '2026-12-31');

    expect(res.total).toBe(3);
    expect(res.datos[0].nombreUsuario).toBe('fingolfin');
    expect(res.datos[0].cantidad).toBe(2);
    expect(res.datos[1].cantidad).toBe(1);
  });

  it('agrupa comentarios por tiempo y por publicacion dentro del rango', async () => {
    const p1 = new Types.ObjectId();
    const p2 = new Types.ObjectId();

    const pubs = [
      {
        _id: p1,
        titulo: 'Post 1',
        comentarios: [
          { createdAt: new Date('2026-11-10T10:00:00Z') },
          { createdAt: new Date('2026-11-10T15:00:00Z') },
          { createdAt: new Date('2026-01-01T10:00:00Z') },
        ],
      },
      {
        _id: p2,
        titulo: 'Post 2',
        comentarios: [{ createdAt: new Date('2026-11-12T12:00:00Z') }],
      },
    ];

    const mockModel = {
      find: vi.fn().mockReturnValue({
        select: vi.fn().mockReturnValue({
          exec: vi.fn().mockResolvedValue(pubs),
        }),
      }),
    } as any;

    const service = new EstadisticasService(mockModel);

    const porTiempo = await service.comentariosPorTiempo(
      '2026-11-01',
      '2026-11-30',
    );
    expect(porTiempo.total).toBe(3);
    expect(porTiempo.datos).toEqual([
      { fecha: '2026-11-10', cantidad: 2 },
      { fecha: '2026-11-12', cantidad: 1 },
    ]);

    const porPub = await service.comentariosPorPublicacion(
      '2026-11-01',
      '2026-11-30',
    );
    expect(porPub.total).toBe(3);
    expect(porPub.datos[0].titulo).toBe('Post 1');
    expect(porPub.datos[0].cantidad).toBe(2);
  });
});
