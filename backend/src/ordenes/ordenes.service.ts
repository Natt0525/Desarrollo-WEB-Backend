import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, IsNull, Repository } from 'typeorm';
import type { ArchivoSubido } from '../archivos/almacenamiento-imagenes.js';
import { Cliente } from '../clientes/cliente.entity.js';
import { OrdenReparacion, type EstadoOrden } from '../ganancias/orden-reparacion.entity.js';
import { PagoReparacion } from '../ganancias/pago-reparacion.entity.js';
import { TrabajoReparacion } from '../ganancias/trabajo-reparacion.entity.js';
import { Tecnico } from '../tecnicos/tecnico.entity.js';
import { eliminarImagenesPrivadas } from '../archivos/almacenamiento-imagenes.js';
import { guardarFotosOrden, leerFotoOrden } from './almacenamiento-fotos-orden.js';
import { FotoOrden } from './foto-orden.entity.js';
import type { ActualizarOrdenDto, ActualizarTrabajoDto, ConsultarOrdenesDto, CrearOrdenDto, CrearPresupuestoDto, CrearTrabajoDto, RegistrarPagoDto, ResponderPresupuestoDto } from './ordenes.schemas.js';
import { ItemPresupuesto, Presupuesto, RespuestaPresupuesto } from './presupuesto.entity.js';

const fechaUtc = (valor: string) => new Date(`${valor}T12:00:00.000Z`);
const estadosCierre: EstadoOrden[] = ['entregado', 'devuelto_sin_reparar', 'cancelado'];

@Injectable()
export class OrdenesService {
  constructor(
    @InjectRepository(OrdenReparacion) private readonly ordenes: Repository<OrdenReparacion>,
    @InjectRepository(FotoOrden) private readonly fotos: Repository<FotoOrden>,
    private readonly dataSource: DataSource,
  ) {}

  async listar(consulta: ConsultarOrdenesDto) {
    const query = this.ordenes.createQueryBuilder('orden')
      .innerJoinAndSelect('orden.cliente', 'cliente')
      .leftJoinAndSelect('orden.trabajos', 'trabajo', 'trabajo.fecha_baja IS NULL')
      .leftJoinAndSelect('trabajo.tecnico', 'tecnico')
      .leftJoinAndSelect('orden.pagos', 'pago')
      .where('orden.fecha_baja IS NULL')
      .orderBy('orden.fechaRecepcion', 'DESC')
      .addOrderBy('orden.id', 'DESC');
    if (consulta.estado) query.andWhere('orden.estado = :estado', { estado: consulta.estado });
    if (consulta.buscar) {
      query.andWhere('(orden.codigo LIKE :buscar OR cliente.nombre LIKE :buscar OR cliente.telefono LIKE :buscar OR orden.marca LIKE :buscar OR orden.modelo LIKE :buscar OR orden.falla_reportada LIKE :buscar)', { buscar: `%${consulta.buscar}%` });
    }
    return Promise.all((await query.getMany()).map((orden) => this.presentar(orden, false)));
  }

  async listarAsignados(usuarioId: string) {
    const trabajos = await this.dataSource.getRepository(TrabajoReparacion).createQueryBuilder('trabajo')
      .innerJoinAndSelect('trabajo.tecnico', 'tecnico')
      .innerJoinAndSelect('trabajo.orden', 'orden')
      .innerJoinAndSelect('orden.cliente', 'cliente')
      .where('tecnico.usuario_id = :usuarioId', { usuarioId })
      .andWhere('tecnico.activo = true').andWhere('tecnico.fecha_baja IS NULL')
      .andWhere('trabajo.fecha_baja IS NULL').andWhere('orden.fecha_baja IS NULL')
      .orderBy('orden.fecha_recepcion', 'DESC').getMany();
    return trabajos.map((trabajo) => ({
      id: trabajo.id, descripcion: trabajo.descripcion, estado: trabajo.estado, diagnostico: trabajo.diagnostico,
      ordenCodigo: trabajo.orden.codigo, clienteNombre: trabajo.orden.cliente.nombre,
      equipo: `${trabajo.orden.marca} ${trabajo.orden.modelo}`, fallaReportada: trabajo.orden.fallaReportada,
      accesorios: trabajo.orden.accesorios, ubicacion: trabajo.orden.ubicacion,
      siguientePaso: trabajo.orden.siguientePaso, fechaRecepcion: trabajo.orden.fechaRecepcion.toISOString(),
      fechaPrometida: trabajo.orden.fechaPrometida?.toISOString() ?? null,
    }));
  }

  async obtener(codigo: string) {
    const orden = await this.ordenes.findOne({
      where: { codigo, fechaBaja: IsNull() },
      relations: { cliente: true, trabajos: { tecnico: true }, pagos: true },
    });
    if (!orden) throw new NotFoundException('Orden de reparación no encontrada.');
    return this.presentar(orden, true);
  }

  async crear(datos: CrearOrdenDto, usuarioId: string) {
    const codigo = await this.dataSource.transaction(async (manager) => {
      const cliente = await manager.getRepository(Cliente).findOne({ where: { codigo: datos.clienteCodigo, activo: true, fechaBaja: IsNull() } });
      if (!cliente) throw new NotFoundException('Cliente activo no encontrado.');
      const repositorio = manager.getRepository(OrdenReparacion);
      const orden = await repositorio.save(repositorio.create({
        codigo: `TMP-${crypto.randomUUID().slice(0, 16)}`, clienteId: cliente.id,
        marca: datos.marca, modelo: datos.modelo, imei: datos.imei || null,
        fallaReportada: datos.fallaReportada, accesorios: datos.accesorios || null,
        verificacionPendiente: datos.verificacionPendiente, diagnostico: null, estado: 'recibido',
        ubicacion: datos.ubicacion || null, siguientePaso: datos.siguientePaso || 'Realizar diagnóstico',
        fechaRecepcion: fechaUtc(datos.fechaRecepcion), fechaPrometida: datos.fechaPrometida ? fechaUtc(datos.fechaPrometida) : null,
        fechaCierre: null, creadoPorUsuarioId: usuarioId,
      }));
      orden.codigo = `OR-${orden.id.padStart(5, '0')}`;
      await repositorio.save(orden);
      return orden.codigo;
    });
    return this.obtener(codigo);
  }

  async actualizar(codigo: string, datos: ActualizarOrdenDto) {
    const orden = await this.buscarEntidad(codigo);
    if (datos.diagnostico !== undefined) orden.diagnostico = datos.diagnostico || null;
    if (datos.estado !== undefined) {
      orden.estado = datos.estado;
      orden.fechaCierre = estadosCierre.includes(datos.estado) ? (orden.fechaCierre ?? new Date()) : null;
    }
    if (datos.ubicacion !== undefined) orden.ubicacion = datos.ubicacion || null;
    if (datos.siguientePaso !== undefined) orden.siguientePaso = datos.siguientePaso || null;
    if (datos.fechaPrometida !== undefined) orden.fechaPrometida = datos.fechaPrometida ? fechaUtc(datos.fechaPrometida) : null;
    await this.ordenes.save(orden);
    return this.obtener(codigo);
  }

  async crearTrabajo(codigo: string, datos: CrearTrabajoDto) {
    const orden = await this.buscarEntidad(codigo);
    const tecnico = await this.resolverTecnico(datos.tecnicoCodigo);
    const repositorio = this.dataSource.getRepository(TrabajoReparacion);
    await repositorio.save(repositorio.create({
      ordenId: orden.id, tecnicoId: tecnico?.id ?? null, descripcion: datos.descripcion,
      diagnostico: datos.diagnostico || null, estado: tecnico ? 'asignado' : 'pendiente',
      precio: datos.precio ?? null, capital: datos.capital ?? null, fechaInicio: null, fechaFinalizacion: null,
    }));
    return this.obtener(codigo);
  }

  async actualizarTrabajo(codigo: string, id: string, datos: ActualizarTrabajoDto) {
    const orden = await this.buscarEntidad(codigo);
    const repositorio = this.dataSource.getRepository(TrabajoReparacion);
    const trabajo = await repositorio.findOne({ where: { id, ordenId: orden.id, fechaBaja: IsNull() } });
    if (!trabajo) throw new NotFoundException('Trabajo no encontrado en esta orden.');
    if (datos.tecnicoCodigo !== undefined) trabajo.tecnicoId = (await this.resolverTecnico(datos.tecnicoCodigo))?.id ?? null;
    if (datos.descripcion !== undefined) trabajo.descripcion = datos.descripcion;
    if (datos.diagnostico !== undefined) trabajo.diagnostico = datos.diagnostico || null;
    if (datos.precio !== undefined) trabajo.precio = datos.precio;
    if (datos.capital !== undefined) trabajo.capital = datos.capital;
    if (datos.estado !== undefined) {
      trabajo.estado = datos.estado;
      if (datos.estado === 'en_progreso') trabajo.fechaInicio ??= new Date();
      trabajo.fechaFinalizacion = datos.estado === 'completado' ? (trabajo.fechaFinalizacion ?? new Date()) : null;
    }
    await repositorio.save(trabajo);
    return this.obtener(codigo);
  }

  async crearPresupuesto(codigo: string, datos: CrearPresupuestoDto, usuarioId: string) {
    const orden = await this.buscarEntidad(codigo);
    await this.dataSource.transaction(async (manager) => {
      const trabajos = manager.getRepository(TrabajoReparacion);
      for (const item of datos.items) {
        if (item.trabajoId && !await trabajos.existsBy({ id: item.trabajoId, ordenId: orden.id, fechaBaja: IsNull() })) throw new BadRequestException('Un trabajo del presupuesto no pertenece a la orden.');
      }
      const repositorio = manager.getRepository(Presupuesto);
      const ultimo = await repositorio.createQueryBuilder('presupuesto').select('MAX(presupuesto.numero_version)', 'version').where('presupuesto.orden_reparacion_id = :ordenId', { ordenId: orden.id }).getRawOne<{ version: string | null }>();
      const montoTotal = Math.round(datos.items.reduce((total, item) => total + item.cantidad * item.precioUnitario, 0) * 100) / 100;
      const presupuesto = await repositorio.save(repositorio.create({ ordenId: orden.id, version: Number(ultimo?.version ?? 0) + 1, montoTotal, notas: datos.notas || null, creadoPorUsuarioId: usuarioId }));
      const items = manager.getRepository(ItemPresupuesto);
      await items.save(datos.items.map((item) => items.create({ presupuestoId: presupuesto.id, trabajoId: item.trabajoId ?? null, descripcion: item.descripcion, cantidad: item.cantidad, precioUnitario: item.precioUnitario })));
      const respuestas = manager.getRepository(RespuestaPresupuesto);
      await respuestas.save(respuestas.create({ presupuestoId: presupuesto.id, respuesta: 'pendiente', comentario: null, fechaRespuesta: new Date() }));
      orden.estado = 'esperando_aprobacion';
      orden.siguientePaso = 'Esperar respuesta del cliente';
      await manager.getRepository(OrdenReparacion).save(orden);
    });
    return this.obtener(codigo);
  }

  async responderPresupuesto(codigo: string, id: string, datos: ResponderPresupuestoDto) {
    const orden = await this.buscarEntidad(codigo);
    await this.dataSource.transaction(async (manager) => {
      const presupuesto = await manager.getRepository(Presupuesto).findOne({ where: { id, ordenId: orden.id }, relations: { items: true, respuesta: true } });
      if (!presupuesto) throw new NotFoundException('Presupuesto no encontrado en esta orden.');
      const respuesta = presupuesto.respuesta ?? manager.getRepository(RespuestaPresupuesto).create({ presupuestoId: presupuesto.id });
      respuesta.respuesta = datos.respuesta; respuesta.comentario = datos.comentario || null; respuesta.fechaRespuesta = new Date();
      await manager.getRepository(RespuestaPresupuesto).save(respuesta);
      if (datos.respuesta === 'aprobado') {
        const trabajos = manager.getRepository(TrabajoReparacion);
        for (const item of presupuesto.items) if (item.trabajoId) await trabajos.update(item.trabajoId, { precio: Math.round(item.cantidad * item.precioUnitario * 100) / 100 });
        orden.estado = 'aprobado'; orden.siguientePaso = 'Programar reparación';
      } else if (datos.respuesta === 'rechazado') {
        orden.estado = 'devuelto_sin_reparar'; orden.siguientePaso = 'Coordinar devolución'; orden.fechaCierre = new Date();
      } else if (datos.respuesta === 'cambio_solicitado') {
        orden.estado = 'diagnostico'; orden.siguientePaso = 'Preparar nueva versión del presupuesto';
      } else {
        orden.estado = 'esperando_aprobacion'; orden.siguientePaso = 'Esperar respuesta del cliente';
      }
      await manager.getRepository(OrdenReparacion).save(orden);
    });
    return this.obtener(codigo);
  }

  async registrarPago(codigo: string, datos: RegistrarPagoDto, usuarioId: string) {
    const orden = await this.buscarEntidad(codigo);
    const repositorio = this.dataSource.getRepository(PagoReparacion);
    await repositorio.save(repositorio.create({ ordenId: orden.id, tipo: datos.tipo, monto: datos.monto, metodo: datos.metodo, referencia: datos.referencia || null, recibidoPorUsuarioId: usuarioId, fechaPago: fechaUtc(datos.fecha) }));
    return this.obtener(codigo);
  }

  async agregarFotos(codigo: string, tipo: FotoOrden['tipo'], archivos: ArchivoSubido[]) {
    const orden = await this.buscarEntidad(codigo);
    const guardadas = await guardarFotosOrden(archivos);
    try {
      await this.fotos.save(guardadas.map((foto) => this.fotos.create({ ordenId: orden.id, tipo, ...foto, esPrivada: true })));
    } catch (error) {
      await eliminarImagenesPrivadas(guardadas.map(({ ruta }) => ruta));
      throw error;
    }
    return this.obtener(codigo);
  }

  async obtenerFoto(codigo: string, id: string) {
    const orden = await this.buscarEntidad(codigo);
    const foto = await this.fotos.findOne({ where: { id, ordenId: orden.id } });
    if (!foto) throw new NotFoundException('FotografA-a no encontrada en esta orden.');
    return { contenido: await leerFotoOrden(foto.ruta), tipoMime: foto.tipoMime, nombre: foto.nombreOriginal };
  }

  private async buscarEntidad(codigo: string) {
    const orden = await this.ordenes.findOne({ where: { codigo, fechaBaja: IsNull() } });
    if (!orden) throw new NotFoundException('Orden de reparación no encontrada.');
    return orden;
  }

  private async resolverTecnico(codigo?: string) {
    if (!codigo) return null;
    const tecnico = await this.dataSource.getRepository(Tecnico).findOne({ where: { codigo, activo: true, fechaBaja: IsNull() } });
    if (!tecnico) throw new NotFoundException('Técnico activo no encontrado.');
    return tecnico;
  }

  private async presentar(orden: OrdenReparacion, detalle: boolean) {
    const pagos = orden.pagos ?? [];
    const pagado = pagos.reduce((total, pago) => total + (pago.tipo === 'reembolso' ? -pago.monto : pago.monto), 0);
    const base = {
      codigo: orden.codigo, clienteCodigo: orden.cliente.codigo, clienteNombre: orden.cliente.nombre, clienteTelefono: orden.cliente.telefono,
      marca: orden.marca, modelo: orden.modelo, imei: orden.imei, fallaReportada: orden.fallaReportada, accesorios: orden.accesorios,
      verificacionPendiente: orden.verificacionPendiente, diagnostico: orden.diagnostico, estado: orden.estado, ubicacion: orden.ubicacion,
      siguientePaso: orden.siguientePaso, fechaRecepcion: orden.fechaRecepcion.toISOString(), fechaPrometida: orden.fechaPrometida?.toISOString() ?? null,
      fechaCierre: orden.fechaCierre?.toISOString() ?? null,
      trabajos: (orden.trabajos ?? []).filter((trabajo) => !trabajo.fechaBaja).map((trabajo) => ({
        id: trabajo.id, tecnicoCodigo: trabajo.tecnico?.codigo ?? null, tecnicoNombre: trabajo.tecnico?.nombre ?? null,
        descripcion: trabajo.descripcion, diagnostico: trabajo.diagnostico, estado: trabajo.estado, precio: trabajo.precio, capital: trabajo.capital,
      })),
      pagado: Math.round(pagado * 100) / 100,
    };
    if (!detalle) return base;
    const presupuestos = await this.dataSource.getRepository(Presupuesto).find({ where: { ordenId: orden.id }, relations: { items: true, respuesta: true }, order: { version: 'DESC' } });
    const fotos = await this.fotos.find({ where: { ordenId: orden.id }, order: { fechaRegistro: 'DESC' } });
    const totalVigente = presupuestos.find((presupuesto) => presupuesto.respuesta?.respuesta === 'aprobado')?.montoTotal ?? presupuestos[0]?.montoTotal ?? 0;
    return {
      ...base, saldo: Math.max(0, Math.round((totalVigente - pagado) * 100) / 100),
      pagos: pagos.map((pago) => ({ id: pago.id, tipo: pago.tipo, monto: pago.monto, metodo: pago.metodo, referencia: pago.referencia, fecha: pago.fechaPago.toISOString() })),
      presupuestos: presupuestos.map((presupuesto) => ({ id: presupuesto.id, version: presupuesto.version, montoTotal: presupuesto.montoTotal, notas: presupuesto.notas, fecha: presupuesto.fechaRegistro.toISOString(), respuesta: presupuesto.respuesta?.respuesta ?? 'pendiente', comentarioRespuesta: presupuesto.respuesta?.comentario ?? null, items: presupuesto.items.map((item) => ({ id: item.id, trabajoId: item.trabajoId, descripcion: item.descripcion, cantidad: item.cantidad, precioUnitario: item.precioUnitario })) })),
      fotos: fotos.map((foto) => ({ id: foto.id, tipo: foto.tipo, nombreOriginal: foto.nombreOriginal, fecha: foto.fechaRegistro.toISOString(), url: `/ordenes/${orden.codigo}/fotos/${foto.id}` })),
    };
  }
}
