import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, IsNull, Repository } from 'typeorm';
import { Cliente } from '../clientes/cliente.entity.js';
import { Tecnico } from '../tecnicos/tecnico.entity.js';
import { ComisionTecnico } from './comision-tecnico.entity.js';
import type { ActualizarCapitalDto, ConsultarGananciasDto, CrearGananciaDto } from './ganancias.schemas.js';
import { OrdenReparacion } from './orden-reparacion.entity.js';
import { PagoReparacion } from './pago-reparacion.entity.js';
import { TrabajoReparacion } from './trabajo-reparacion.entity.js';

const PORCENTAJE_COMISION = 0.5;

@Injectable()
export class GananciasService {
  constructor(
    @InjectRepository(TrabajoReparacion) private readonly trabajos: Repository<TrabajoReparacion>,
    private readonly dataSource: DataSource,
  ) {}

  async listar(consulta: ConsultarGananciasDto) {
    const query = this.trabajos.createQueryBuilder('trabajo')
      .innerJoinAndSelect('trabajo.orden', 'orden')
      .innerJoinAndSelect('orden.cliente', 'cliente')
      .innerJoinAndSelect('trabajo.tecnico', 'tecnico')
      .leftJoinAndSelect('trabajo.comision', 'comision')
      .where('trabajo.estado = :estado', { estado: 'completado' })
      .andWhere('trabajo.fecha_baja IS NULL')
      .andWhere('orden.fecha_baja IS NULL')
      .orderBy('trabajo.fechaFinalizacion', 'DESC')
      .addOrderBy('trabajo.id', 'DESC');

    if (consulta.mes) {
      const inicio = new Date(`${consulta.mes}-01T00:00:00.000Z`);
      const fin = new Date(inicio);
      fin.setUTCMonth(fin.getUTCMonth() + 1);
      query.andWhere('trabajo.fecha_finalizacion >= :inicio AND trabajo.fecha_finalizacion < :fin', { inicio, fin });
    }

    return (await query.getMany()).map((trabajo) => this.presentar(trabajo));
  }

  async crear(datos: CrearGananciaDto) {
    const trabajoId = await this.dataSource.transaction(async (manager) => {
      const clientes = manager.getRepository(Cliente);
      const tecnicos = manager.getRepository(Tecnico);
      const cliente = await clientes.findOne({ where: { codigo: datos.clienteCodigo, activo: true, fechaBaja: IsNull() } });
      if (!cliente) throw new NotFoundException('Cliente activo no encontrado.');
      if (!cliente.modeloCelular) throw new BadRequestException('El cliente no tiene un modelo de celular registrado.');
      const tecnico = await tecnicos.findOne({ where: { codigo: datos.tecnicoCodigo, activo: true, fechaBaja: IsNull() } });
      if (!tecnico) throw new NotFoundException('Técnico activo no encontrado.');

      const fecha = new Date(`${datos.fecha}T12:00:00.000Z`);
      const ordenes = manager.getRepository(OrdenReparacion);
      const orden = await ordenes.save(ordenes.create({
        codigo: `TMP-${crypto.randomUUID().slice(0, 16)}`,
        clienteId: cliente.id,
        marca: cliente.modeloCelular.split(/\s+/)[0] || 'No registrada',
        modelo: cliente.modeloCelular,
        imei: null,
        fallaReportada: datos.trabajo,
        accesorios: null,
        verificacionPendiente: false,
        diagnostico: datos.trabajo,
        estado: 'entregado',
        ubicacion: null,
        siguientePaso: 'Servicio finalizado',
        fechaRecepcion: fecha,
        fechaPrometida: null,
        fechaCierre: fecha,
        creadoPorUsuarioId: null,
      }));
      orden.codigo = `OR-${orden.id.padStart(5, '0')}`;
      await ordenes.save(orden);

      const repositorioTrabajos = manager.getRepository(TrabajoReparacion);
      const trabajo = await repositorioTrabajos.save(repositorioTrabajos.create({
        ordenId: orden.id,
        tecnicoId: tecnico.id,
        descripcion: datos.trabajo,
        diagnostico: datos.trabajo,
        estado: 'completado',
        precio: datos.cobrado,
        capital: datos.capital,
        fechaInicio: fecha,
        fechaFinalizacion: fecha,
      }));

      if (datos.cobrado > 0) {
        const pagos = manager.getRepository(PagoReparacion);
        await pagos.save(pagos.create({
          ordenId: orden.id,
          tipo: 'pago',
          monto: datos.cobrado,
          metodo: datos.metodoPago,
          referencia: null,
          recibidoPorUsuarioId: null,
          fechaPago: fecha,
        }));
      }

      const ganancia = Math.max(0, datos.cobrado - datos.capital);
      const comisiones = manager.getRepository(ComisionTecnico);
      await comisiones.save(comisiones.create({
        trabajoId: trabajo.id,
        tecnicoId: tecnico.id,
        gananciaBruta: ganancia,
        porcentaje: PORCENTAJE_COMISION,
        monto: this.calcularComision(ganancia),
        estado: 'pendiente',
        fechaPago: null,
      }));
      return trabajo.id;
    });

    return this.obtener(trabajoId);
  }

  async actualizarCapital(id: string, datos: ActualizarCapitalDto) {
    await this.dataSource.transaction(async (manager) => {
      const trabajos = manager.getRepository(TrabajoReparacion);
      const trabajo = await trabajos.findOne({ where: { id }, relations: { comision: true } });
      if (!trabajo) throw new NotFoundException('Trabajo no encontrado.');
      trabajo.capital = datos.capital;
      await trabajos.save(trabajo);
      if (trabajo.comision) {
        const ganancia = Math.max(0, (trabajo.precio ?? 0) - datos.capital);
        trabajo.comision.gananciaBruta = ganancia;
        trabajo.comision.monto = this.calcularComision(ganancia);
        await manager.getRepository(ComisionTecnico).save(trabajo.comision);
      }
    });
    return this.obtener(id);
  }

  private async obtener(id: string) {
    const trabajo = await this.trabajos.findOne({
      where: { id },
      relations: { orden: { cliente: true }, tecnico: true, comision: true },
    });
    if (!trabajo) throw new NotFoundException('Trabajo no encontrado.');
    return this.presentar(trabajo);
  }

  private calcularComision(ganancia: number) {
    return Math.round(ganancia * PORCENTAJE_COMISION * 100) / 100;
  }

  private presentar(trabajo: TrabajoReparacion) {
    const cobrado = trabajo.precio ?? 0;
    const capital = trabajo.capital ?? 0;
    return {
      id: trabajo.id,
      ordenCodigo: trabajo.orden.codigo,
      fecha: (trabajo.fechaFinalizacion ?? trabajo.fechaRegistro).toISOString().slice(0, 10),
      tecnicoCodigo: trabajo.tecnico?.codigo ?? '',
      tecnicoNombre: trabajo.tecnico?.nombre ?? 'Sin técnico',
      clienteCodigo: trabajo.orden.cliente.codigo,
      clienteNombre: trabajo.orden.cliente.nombre,
      modelo: trabajo.orden.modelo,
      trabajo: trabajo.descripcion,
      cobrado,
      capital,
      ganancia: cobrado - capital,
      comisionTecnico: trabajo.comision?.monto ?? 0,
    };
  }
}
