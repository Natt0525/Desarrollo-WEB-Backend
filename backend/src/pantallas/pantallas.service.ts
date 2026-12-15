import { Injectable, NotFoundException } from '@nestjs/common';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { eliminarImagenes, guardarImagenes, type ArchivoSubido, urlImagen } from '../archivos/almacenamiento-imagenes.js';
import { CompatibilidadPantalla } from './compatibilidad-pantalla.entity.js';
import { FotoPantalla } from './foto-pantalla.entity.js';
import { Pantalla } from './pantalla.entity.js';
import type {
  ActualizarPantallaDto,
  AjustarStockDto,
  ConsultarPantallasDto,
  CrearPantallaDto,
} from './pantallas.schemas.js';
import { Proveedor } from './proveedor.entity.js';

@Injectable()
export class PantallasService {
  private readonly pantallas: Repository<Pantalla>;

  constructor(private readonly dataSource: DataSource) {
    this.pantallas = dataSource.getRepository(Pantalla);
  }

  async listar(consulta: ConsultarPantallasDto) {
    const query = this.pantallas
      .createQueryBuilder('pantalla')
      .leftJoinAndSelect('pantalla.proveedor', 'proveedor')
      .leftJoinAndSelect('pantalla.compatibilidades', 'compatibilidad')
      .leftJoinAndSelect('pantalla.fotos', 'foto')
      .withDeleted()
      .distinct(true)
      .orderBy('pantalla.fechaRegistro', 'DESC');

    if (!consulta.incluirInactivos) {
      query.andWhere('pantalla.activo = :activo', { activo: true });
      query.andWhere('pantalla.fechaBaja IS NULL');
    }
    if (consulta.tecnologia) {
      query.andWhere('pantalla.tecnologia = :tecnologia', {
        tecnologia: consulta.tecnologia.toLowerCase(),
      });
    }
    if (consulta.buscar) {
      query.andWhere(
        '(pantalla.codigo LIKE :buscar OR pantalla.marca LIKE :buscar OR pantalla.modelo LIKE :buscar OR compatibilidad.marca LIKE :buscar OR compatibilidad.modelo LIKE :buscar OR compatibilidad.codigoModelo LIKE :buscar)',
        { buscar: `%${consulta.buscar}%` },
      );
    }
    return (await query.getMany()).map((pantalla) => this.presentar(pantalla));
  }

  async obtener(codigo: string) {
    const pantalla = await this.pantallas.findOne({
      where: { codigo },
      relations: { proveedor: true, compatibilidades: true, fotos: true },
      withDeleted: true,
    });
    if (!pantalla) throw new NotFoundException('Pantalla no encontrada.');
    return pantalla;
  }

  async obtenerPresentado(codigo: string) {
    return this.presentar(await this.obtener(codigo));
  }

  async crear(datos: CrearPantallaDto) {
    return this.dataSource.transaction(async (manager) => {
      const repositorio = manager.getRepository(Pantalla);
      const proveedor = await this.obtenerOCrearProveedor(manager, datos.proveedor);
      const pantalla = repositorio.create({
        codigo: `TMP-${crypto.randomUUID().slice(0, 16)}`,
        ...this.camposPersistentes(datos),
        proveedorId: proveedor.id,
        activo: true,
      });
      const guardada = await repositorio.save(pantalla);
      guardada.codigo = `PT-${guardada.id.padStart(4, '0')}`;
      await repositorio.save(guardada);
      await this.guardarCompatibilidades(manager.getRepository(CompatibilidadPantalla), guardada.id, datos.compatibilidades);
      return this.presentar(await repositorio.findOneOrFail({
        where: { id: guardada.id },
        relations: { proveedor: true, compatibilidades: true, fotos: true },
      }));
    });
  }

  async actualizar(codigo: string, datos: ActualizarPantallaDto) {
    const actual = await this.obtener(codigo);
    return this.dataSource.transaction(async (manager) => {
      const repositorio = manager.getRepository(Pantalla);
      if (datos.proveedor !== undefined) {
        const proveedor = await this.obtenerOCrearProveedor(manager, datos.proveedor);
        actual.proveedorId = proveedor.id;
      }
      Object.assign(actual, this.camposPersistentes(datos));
      await repositorio.save(actual);
      if (datos.compatibilidades) {
        const compatibilidades = manager.getRepository(CompatibilidadPantalla);
        await compatibilidades.delete({ pantallaId: actual.id });
        await this.guardarCompatibilidades(compatibilidades, actual.id, datos.compatibilidades);
      }
      return this.presentar(await repositorio.findOneOrFail({
        where: { id: actual.id },
        relations: { proveedor: true, compatibilidades: true, fotos: true },
        withDeleted: true,
      }));
    });
  }

  async ajustarStock(codigo: string, datos: AjustarStockDto) {
    const pantalla = await this.obtener(codigo);
    pantalla.stock = datos.stock;
    return this.presentar(await this.pantallas.save(pantalla));
  }

  async desactivar(codigo: string) {
    const pantalla = await this.obtener(codigo);
    if (!pantalla.fechaBaja) {
      pantalla.activo = false;
      pantalla.fechaBaja = new Date();
      await this.pantallas.save(pantalla);
    }
    return this.presentar(pantalla);
  }

  async reactivar(codigo: string) {
    const pantalla = await this.obtener(codigo);
    pantalla.activo = true;
    pantalla.fechaBaja = null;
    return this.presentar(await this.pantallas.save(pantalla));
  }

  async reemplazarFotos(codigo: string, archivos: ArchivoSubido[]) {
    const pantalla = await this.obtener(codigo);
    const nuevas = await guardarImagenes(archivos, 'pantallas');
    const anteriores = pantalla.fotos ?? [];

    try {
      await this.dataSource.transaction(async (manager) => {
        const repositorio = manager.getRepository(FotoPantalla);
        await repositorio.delete({ pantallaId: pantalla.id });
        await repositorio.save(nuevas.map((foto, indice) => repositorio.create({
          pantallaId: pantalla.id,
          ruta: foto.ruta,
          nombreOriginal: foto.nombreOriginal,
          tipoMime: foto.tipoMime,
          tamano: foto.tamano,
          posicion: indice + 1,
        })));
      });
    } catch (error) {
      await eliminarImagenes(nuevas.map(({ ruta }) => ruta));
      throw error;
    }

    await eliminarImagenes(anteriores.map(({ ruta }) => ruta));
    return this.presentar(await this.pantallas.findOneOrFail({
      where: { id: pantalla.id },
      relations: { proveedor: true, compatibilidades: true, fotos: true },
      withDeleted: true,
    }));
  }

  private camposPersistentes(datos: Partial<CrearPantallaDto>): Partial<Pantalla> {
    const {
      proveedor: _proveedor,
      compatibilidades: _compatibilidades,
      garantia,
      ubicacion,
      notas,
      ...campos
    } = datos;
    return {
      ...campos,
      ...(garantia !== undefined ? { garantia: garantia || null } : {}),
      ...(ubicacion !== undefined ? { ubicacion: ubicacion || null } : {}),
      ...(notas !== undefined ? { notas: notas || null } : {}),
    };
  }

  private async obtenerOCrearProveedor(manager: EntityManager, nombre: string) {
    const repositorio = manager.getRepository(Proveedor);
    const existente = await repositorio.findOne({ where: { nombre }, withDeleted: true });
    if (existente) {
      if (existente.fechaBaja) {
        existente.activo = true;
        existente.fechaBaja = null;
        return repositorio.save(existente);
      }
      return existente;
    }
    return repositorio.save(repositorio.create({ nombre, activo: true }));
  }

  private async guardarCompatibilidades(
    repositorio: Repository<CompatibilidadPantalla>,
    pantallaId: string,
    compatibilidades: CrearPantallaDto['compatibilidades'],
  ) {
    await repositorio.save(compatibilidades.map((compatibilidad) => repositorio.create({
      pantallaId,
      marca: compatibilidad.marca,
      modelo: compatibilidad.modelo,
      codigoModelo: compatibilidad.codigoModelo || null,
    })));
  }

  private presentar(pantalla: Pantalla) {
    const { proveedor, fotos, ...datos } = pantalla;
    return {
      ...datos,
      proveedor: proveedor?.nombre ?? null,
      fotos: (fotos ?? [])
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
