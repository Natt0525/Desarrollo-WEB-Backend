import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { eliminarImagenes, guardarImagenes, type ArchivoSubido, urlImagen } from '../archivos/almacenamiento-imagenes.js';
import { Celular } from './celular.entity.js';
import type {
  ActualizarCelularDto,
  ConsultarCelularesDto,
  CrearCelularDto,
} from './celulares.schemas.js';
import { RevisionCelular } from './revision-celular.entity.js';
import { FotoCelular } from './foto-celular.entity.js';

@Injectable()
export class CelularesService {
  constructor(
    @InjectRepository(Celular)
    private readonly celulares: Repository<Celular>,
    private readonly dataSource: DataSource,
  ) {}

  async listar(consulta: ConsultarCelularesDto) {
    const query = this.celulares
      .createQueryBuilder('celular')
      .leftJoinAndSelect('celular.revisiones', 'revision')
      .leftJoinAndSelect('celular.fotos', 'foto', 'foto.esPrivada = :fotoPublica', { fotoPublica: false })
      .withDeleted()
      .orderBy('celular.fechaRegistro', 'DESC');

    if (!consulta.incluirInactivos) {
      query.andWhere('celular.activo = :activo', { activo: true });
      query.andWhere('celular.fechaBaja IS NULL');
    }
    if (consulta.estado) {
      const estados = {
        Disponible: 'available',
        Reservado: 'reserved',
        Vendido: 'sold',
      } as const;
      query.andWhere('celular.estado = :estado', {
        estado: estados[consulta.estado],
      });
    }
    if (consulta.buscar) {
      query.andWhere(
        '(celular.codigo LIKE :buscar OR celular.marca LIKE :buscar OR celular.modelo LIKE :buscar OR celular.imei LIKE :buscar)',
        { buscar: `%${consulta.buscar}%` },
      );
    }
    return (await query.getMany()).map((celular) => this.presentar(celular));
  }

  async obtener(codigo: string) {
    const celular = await this.celulares.findOne({
      where: { codigo },
      relations: { revisiones: true, fotos: true },
      withDeleted: true,
    });
    if (!celular) throw new NotFoundException('Celular no encontrado.');
    return celular;
  }

  async obtenerPresentado(codigo: string) {
    return this.presentar(await this.obtener(codigo));
  }

  async crear(datos: CrearCelularDto) {
    const duplicado = await this.celulares.findOne({
      where: { imei: datos.imei },
      withDeleted: true,
    });
    if (duplicado) throw new ConflictException('El IMEI ya está registrado.');

    return this.dataSource.transaction(async (manager) => {
      const repositorio = manager.getRepository(Celular);
      const celular = repositorio.create({
        codigo: `TMP-${crypto.randomUUID().slice(0, 16)}`,
        ...this.camposPersistentes(datos),
        activo: true,
      });
      const guardado = await repositorio.save(celular);
      guardado.codigo = `ZT-${guardado.id.padStart(4, '0')}`;
      await repositorio.save(guardado);
      await this.guardarRevisiones(manager.getRepository(RevisionCelular), guardado.id, datos.revisiones);
      return this.presentar(await repositorio.findOneOrFail({
        where: { id: guardado.id },
        relations: { revisiones: true, fotos: true },
      }));
    });
  }

  async actualizar(codigo: string, datos: ActualizarCelularDto) {
    const actual = await this.obtener(codigo);
    if (datos.imei && datos.imei !== actual.imei) {
      const duplicado = await this.celulares.findOne({
        where: { imei: datos.imei },
        withDeleted: true,
      });
      if (duplicado) throw new ConflictException('El IMEI ya está registrado.');
    }

    return this.dataSource.transaction(async (manager) => {
      const repositorio = manager.getRepository(Celular);
      Object.assign(actual, this.camposPersistentes(datos));
      await repositorio.save(actual);
      if (datos.revisiones) {
        const revisiones = manager.getRepository(RevisionCelular);
        await revisiones.delete({ celularId: actual.id });
        await this.guardarRevisiones(revisiones, actual.id, datos.revisiones);
      }
      return this.presentar(await repositorio.findOneOrFail({
        where: { id: actual.id },
        relations: { revisiones: true, fotos: true },
        withDeleted: true,
      }));
    });
  }

  async desactivar(codigo: string) {
    const celular = await this.obtener(codigo);
    if (celular.fechaBaja) return this.presentar(celular);
    celular.activo = false;
    celular.fechaBaja = new Date();
    return this.presentar(await this.celulares.save(celular));
  }

  async reactivar(codigo: string) {
    const celular = await this.obtener(codigo);
    celular.activo = true;
    celular.fechaBaja = null;
    return this.presentar(await this.celulares.save(celular));
  }

  async reemplazarFotos(codigo: string, archivos: ArchivoSubido[]) {
    const celular = await this.obtener(codigo);
    const nuevas = await guardarImagenes(archivos, 'celulares');
    const anteriores = celular.fotos.filter((foto) => !foto.esPrivada);

    try {
      await this.dataSource.transaction(async (manager) => {
        const repositorio = manager.getRepository(FotoCelular);
        await repositorio.delete({ celularId: celular.id, esPrivada: false });
        await repositorio.save(nuevas.map((foto, indice) => repositorio.create({
          celularId: celular.id,
          ruta: foto.ruta,
          nombreOriginal: foto.nombreOriginal,
          tipoMime: foto.tipoMime,
          tamano: foto.tamano,
          posicion: indice + 1,
          esPrivada: false,
        })));
      });
    } catch (error) {
      await eliminarImagenes(nuevas.map(({ ruta }) => ruta));
      throw error;
    }

    await eliminarImagenes(anteriores.map(({ ruta }) => ruta));
    return this.presentar(await this.celulares.findOneOrFail({
      where: { id: celular.id },
      relations: { revisiones: true, fotos: true },
      withDeleted: true,
    }));
  }

  private camposPersistentes(datos: Partial<CrearCelularDto>): Partial<Celular> {
    const { revisiones: _revisiones, red, accesorios, garantia, notas, ...campos } = datos;
    return {
      ...campos,
      ...(red !== undefined ? { red: red || null } : {}),
      ...(accesorios !== undefined ? { accesorios: accesorios || null } : {}),
      ...(garantia !== undefined ? { garantia: garantia || null } : {}),
      ...(notas !== undefined ? { notas: notas || null } : {}),
    };
  }

  private async guardarRevisiones(
    repositorio: Repository<RevisionCelular>,
    celularId: string,
    revisiones: CrearCelularDto['revisiones'],
  ) {
    await repositorio.save(
      revisiones.map((revision) =>
        repositorio.create({
          celularId,
          componente: revision.componente,
          resultado: revision.resultado,
          notas: revision.notas || null,
        }),
      ),
    );
  }

  private presentar(celular: Celular) {
    const { fotos, ...datos } = celular;
    return {
      ...datos,
      fotos: (fotos ?? [])
        .filter((foto) => !foto.esPrivada)
        .sort((a, b) => a.posicion - b.posicion)
        .map((foto) => ({
          id: foto.id,
          url: urlImagen(foto.ruta),
          posicion: foto.posicion,
          nombreOriginal: foto.nombreOriginal,
        })),
    };
  }
}
