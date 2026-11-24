import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  Publicacion,
  PublicacionDocument,
} from './schemas/publicacion.schema';

@Injectable()
export class EstadisticasService {
  constructor(
    @InjectModel(Publicacion.name)
    private readonly publicacionModel: Model<PublicacionDocument>,
  ) {}

  private construirRangoFechas(desde?: string, hasta?: string): {
    inicio: Date;
    fin: Date;
  } {
    const ahora = new Date();
    let inicio: Date;
    let fin: Date;

    if (desde) {
      inicio = /^\d{4}-\d{2}-\d{2}$/.test(desde)
        ? new Date(`${desde}T00:00:00.000Z`)
        : new Date(desde);
      if (Number.isNaN(inicio.getTime())) {
        throw new BadRequestException('la fecha desde no es valida');
      }
    } else {
      inicio = new Date(ahora.getTime() - 30 * 24 * 60 * 60 * 1000);
    }

    if (hasta) {
      fin = /^\d{4}-\d{2}-\d{2}$/.test(hasta)
        ? new Date(`${hasta}T23:59:59.999Z`)
        : new Date(hasta);
      if (Number.isNaN(fin.getTime())) {
        throw new BadRequestException('la fecha hasta no es valida');
      }
    } else {
      fin = new Date(ahora);
    }

    if (inicio.getTime() > fin.getTime()) {
      throw new BadRequestException(
        'la fecha desde no puede ser posterior a la fecha hasta',
      );
    }

    return { inicio, fin };
  }

  async publicacionesPorUsuario(desde?: string, hasta?: string) {
    const { inicio, fin } = this.construirRangoFechas(desde, hasta);

    const publicaciones = await this.publicacionModel
      .find({
        activo: true,
        createdAt: { $gte: inicio, $lte: fin },
      })
      .populate('usuario', 'nombre apellido nombreUsuario')
      .exec();

    const mapa = new Map<
      string,
      {
        usuarioId: string;
        nombreUsuario: string;
        nombreCompleto: string;
        cantidad: number;
      }
    >();

    for (const pub of publicaciones) {
      const autor = pub.usuario as any;
      if (!autor) {
        continue;
      }
      const uid = String(autor._id || autor);
      const existente = mapa.get(uid);
      if (existente) {
        existente.cantidad += 1;
      } else {
        mapa.set(uid, {
          usuarioId: uid,
          nombreUsuario: autor.nombreUsuario || 'usuario',
          nombreCompleto:
            `${autor.nombre || ''} ${autor.apellido || ''}`.trim() ||
            autor.nombreUsuario ||
            'Usuario',
          cantidad: 1,
        });
      }
    }

    const datos = Array.from(mapa.values()).sort(
      (a, b) => b.cantidad - a.cantidad,
    );

    return {
      desde: inicio.toISOString(),
      hasta: fin.toISOString(),
      total: publicaciones.length,
      datos,
    };
  }

  async comentariosPorTiempo(desde?: string, hasta?: string) {
    const { inicio, fin } = this.construirRangoFechas(desde, hasta);

    const publicaciones = await this.publicacionModel
      .find({ activo: true })
      .select('comentarios')
      .exec();

    const porDia = new Map<string, number>();
    let total = 0;

    for (const pub of publicaciones) {
      for (const com of pub.comentarios || []) {
        const fecha = new Date(com.createdAt);
        if (
          fecha.getTime() >= inicio.getTime() &&
          fecha.getTime() <= fin.getTime()
        ) {
          const claveDia = fecha.toISOString().slice(0, 10);
          porDia.set(claveDia, (porDia.get(claveDia) || 0) + 1);
          total += 1;
        }
      }
    }

    const datos = Array.from(porDia.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([fecha, cantidad]) => ({ fecha, cantidad }));

    return {
      desde: inicio.toISOString(),
      hasta: fin.toISOString(),
      total,
      datos,
    };
  }

  async comentariosPorPublicacion(desde?: string, hasta?: string) {
    const { inicio, fin } = this.construirRangoFechas(desde, hasta);

    const publicaciones = await this.publicacionModel
      .find({ activo: true })
      .select('titulo comentarios')
      .exec();

    const datos: Array<{
      publicacionId: string;
      titulo: string;
      cantidad: number;
    }> = [];
    let total = 0;

    for (const pub of publicaciones) {
      let cantidadEnRango = 0;
      for (const com of pub.comentarios || []) {
        const fecha = new Date(com.createdAt);
        if (
          fecha.getTime() >= inicio.getTime() &&
          fecha.getTime() <= fin.getTime()
        ) {
          cantidadEnRango += 1;
        }
      }

      if (cantidadEnRango > 0) {
        datos.push({
          publicacionId: String(pub._id),
          titulo: pub.titulo,
          cantidad: cantidadEnRango,
        });
        total += cantidadEnRango;
      }
    }

    datos.sort((a, b) => b.cantidad - a.cantidad);

    return {
      desde: inicio.toISOString(),
      hasta: fin.toISOString(),
      total,
      datos,
    };
  }
}
