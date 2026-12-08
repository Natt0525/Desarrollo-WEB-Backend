import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { urlImagen } from '../archivos/almacenamiento-imagenes.js';
import { Celular } from '../celulares/celular.entity.js';
import { Pantalla } from '../pantallas/pantalla.entity.js';

export function presentarCelularPublico(celular: Celular) {
  return {
    codigo: celular.codigo,
    marca: celular.marca,
    modelo: celular.modelo,
    almacenamiento: celular.almacenamiento,
    ram: celular.ram,
    color: celular.color,
    estadoEstetico: celular.estadoEstetico,
    bateria: celular.bateria,
    precio: celular.precio,
    estado: celular.estado as 'Disponible' | 'Reservado',
    garantia: celular.garantia,
    accesorios: celular.accesorios,
    revisiones: (celular.revisiones ?? []).map(({ componente, resultado }) => ({ componente, resultado })),
    fotos: (celular.fotos ?? [])
      .filter((foto) => !foto.esPrivada)
      .sort((a, b) => a.posicion - b.posicion)
      .map((foto) => ({ url: urlImagen(foto.ruta), posicion: foto.posicion })),
  };
}

export function presentarPantallaPublica(pantalla: Pantalla) {
  return {
    codigo: pantalla.codigo,
    marca: pantalla.marca,
    modelo: pantalla.modelo,
    tecnologia: pantalla.tecnologia,
    tieneMarco: pantalla.tieneMarco,
    panelOriginal: pantalla.panelOriginal,
    calidad: pantalla.calidad,
    stock: pantalla.stock,
    precio: pantalla.precio,
    compatibilidades: (pantalla.compatibilidades ?? []).map(({ marca, modelo, codigoModelo }) => ({
      marca,
      modelo,
      codigoModelo,
    })),
    fotos: (pantalla.fotos ?? [])
      .sort((a, b) => a.posicion - b.posicion)
      .map((foto) => ({ url: urlImagen(foto.ruta), posicion: foto.posicion })),
  };
}

@Injectable()
export class CatalogoPublicoService {
  constructor(
    @InjectRepository(Celular) private readonly celulares: Repository<Celular>,
    @InjectRepository(Pantalla) private readonly pantallas: Repository<Pantalla>,
  ) {}

  async listarCelulares() {
    const celulares = await this.celulares.createQueryBuilder('celular')
      .leftJoinAndSelect('celular.revisiones', 'revision')
      .leftJoinAndSelect('celular.fotos', 'foto', 'foto.esPrivada = :publica', { publica: false })
      .where('celular.activo = :activo', { activo: true })
      .andWhere('celular.fechaBaja IS NULL')
      .andWhere('celular.estado IN (:...estados)', { estados: ['disponible', 'reservado'] })
      .orderBy("FIELD(celular.estado, 'disponible', 'reservado')", 'ASC')
      .addOrderBy('celular.fechaRegistro', 'DESC')
      .getMany();
    return celulares.map(presentarCelularPublico);
  }

  async listarPantallas() {
    const pantallas = await this.pantallas.createQueryBuilder('pantalla')
      .leftJoinAndSelect('pantalla.compatibilidades', 'compatibilidad')
      .leftJoinAndSelect('pantalla.fotos', 'foto')
      .where('pantalla.activo = :activo', { activo: true })
      .andWhere('pantalla.fechaBaja IS NULL')
      .orderBy('pantalla.stock = 0', 'ASC')
      .addOrderBy('pantalla.fechaRegistro', 'DESC')
      .getMany();
    return pantallas.map(presentarPantallaPublica);
  }
}
