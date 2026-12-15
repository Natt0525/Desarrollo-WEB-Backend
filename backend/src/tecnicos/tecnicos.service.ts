import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import type {
  ActualizarTecnicoDto,
  ConsultarTecnicosDto,
  CrearTecnicoDto,
} from './tecnicos.schemas.js';
import { Tecnico } from './tecnico.entity.js';

@Injectable()
export class TecnicosService {
  constructor(
    @InjectRepository(Tecnico)
    private readonly tecnicos: Repository<Tecnico>,
    private readonly dataSource: DataSource,
  ) {}

  async listar(consulta: ConsultarTecnicosDto) {
    const query = this.tecnicos
      .createQueryBuilder('tecnico')
      .withDeleted()
      .orderBy('tecnico.fechaRegistro', 'DESC');

    if (!consulta.incluirInactivos) {
      query.andWhere('tecnico.activo = :activo', { activo: true });
      query.andWhere('tecnico.fechaBaja IS NULL');
    }

    if (consulta.buscar) {
      const especialidades = {
        microsoldadura: 'microsoldadura',
        hardware: 'hardware',
        software: 'software',
      } as const;
      const especialidad = Object.entries(especialidades).find(([nombre]) =>
        nombre.includes(consulta.buscar.toLocaleLowerCase('es-BO')),
      )?.[1];
      query.andWhere(
        '(tecnico.codigo LIKE :buscar OR tecnico.nombre LIKE :buscar OR tecnico.cargo LIKE :buscar OR tecnico.especialidad LIKE :especialidad OR tecnico.turno LIKE :buscar)',
        {
          buscar: `%${consulta.buscar}%`,
          especialidad: `%${especialidad ?? consulta.buscar}%`,
        },
      );
    }

    return query.getMany();
  }

  async obtener(codigo: string) {
    const tecnico = await this.tecnicos.findOne({
      where: { codigo },
      withDeleted: true,
    });

    if (!tecnico) throw new NotFoundException('Técnico no encontrado.');
    return tecnico;
  }

  async crear(datos: CrearTecnicoDto) {
    return this.dataSource.transaction(async (manager) => {
      const repositorio = manager.getRepository(Tecnico);
      const tecnico = repositorio.create({
        codigo: `TMP-${crypto.randomUUID().slice(0, 16)}`,
        usuarioId: null,
        nombre: datos.nombre,
        cargo: datos.cargo,
        especialidad: datos.especialidad,
        turno: datos.turno || null,
        activo: true,
      });

      const guardado = await repositorio.save(tecnico);
      guardado.codigo = `TEC${guardado.id.padStart(3, '0')}`;
      return repositorio.save(guardado);
    });
  }

  async actualizar(codigo: string, datos: ActualizarTecnicoDto) {
    const tecnico = await this.obtener(codigo);
    if (datos.nombre !== undefined) tecnico.nombre = datos.nombre;
    if (datos.cargo !== undefined) tecnico.cargo = datos.cargo;
    if (datos.especialidad !== undefined)
      tecnico.especialidad = datos.especialidad;
    if (datos.turno !== undefined) tecnico.turno = datos.turno || null;
    return this.tecnicos.save(tecnico);
  }

  async desactivar(codigo: string) {
    const tecnico = await this.obtener(codigo);
    if (tecnico.fechaBaja) return tecnico;
    tecnico.activo = false;
    tecnico.fechaBaja = new Date();
    return this.tecnicos.save(tecnico);
  }

  async reactivar(codigo: string) {
    const tecnico = await this.obtener(codigo);
    tecnico.activo = true;
    tecnico.fechaBaja = null;
    return this.tecnicos.save(tecnico);
  }
}
