import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, IsNull, Repository } from 'typeorm';
import { Usuario } from '../autenticacion/autenticacion.entities.js';
import { Celular } from '../celulares/celular.entity.js';
import { Cliente } from '../clientes/cliente.entity.js';
import { Pantalla } from '../pantallas/pantalla.entity.js';
import type { CrearVentaDto } from './ventas.schemas.js';
import { ItemVenta, MovimientoInventario, PagoVenta, Venta } from './ventas.entities.js';

const redondearDinero = (valor: number) => Math.round((valor + Number.EPSILON) * 100) / 100;

@Injectable()
export class VentasService {
  constructor(
    @InjectRepository(Venta) private readonly ventas: Repository<Venta>,
    private readonly dataSource: DataSource,
  ) {}

  async crear(datos: CrearVentaDto, vendedor: Usuario) {
    const total = redondearDinero(datos.precioUnitario * datos.cantidad);
    const totalPagado = redondearDinero(datos.pagos.reduce((suma, pago) => suma + pago.monto, 0));
    if (totalPagado !== total) {
      throw new BadRequestException(`Los pagos deben sumar exactamente Bs ${total.toFixed(2)}.`);
    }

    const codigo = await this.dataSource.transaction(async (manager) => {
      const clientes = manager.getRepository(Cliente);
      let cliente = await clientes.findOne({
        where: { telefono: datos.cliente.telefono, activo: true, fechaBaja: IsNull() },
      });
      if (!cliente) {
        cliente = await clientes.save(clientes.create({
          codigo: `TMP-${crypto.randomUUID().slice(0, 16)}`,
          nombre: datos.cliente.nombre,
          telefono: datos.cliente.telefono,
          correo: null,
          direccion: null,
          modeloCelular: null,
          activo: true,
        }));
        cliente.codigo = `CL-${cliente.id.padStart(3, '0')}`;
        await clientes.save(cliente);
      }

      let producto: Celular | Pantalla;
      let tipoItem: 'celular_usado' | 'pantalla';
      let descripcion: string;
      let celularId: string | null = null;
      let pantallaId: string | null = null;
      let costoUnitario: number;

      if (datos.tipoItem === 'celular_usado') {
        if (datos.cantidad !== 1) throw new BadRequestException('Cada celular debe venderse como una sola unidad.');
        const celulares = manager.getRepository(Celular);
        const celular = await celulares.findOne({
          where: { codigo: datos.productoCodigo, activo: true, fechaBaja: IsNull() },
          lock: { mode: 'pessimistic_write' },
        });
        if (!celular) throw new NotFoundException('Celular activo no encontrado.');
        if (celular.estado === 'Vendido') throw new ConflictException('El celular ya fue vendido.');
        celular.estado = 'Vendido';
        celular.precio = datos.precioUnitario;
        await celulares.save(celular);
        producto = celular;
        tipoItem = 'celular_usado';
        descripcion = `${celular.marca} ${celular.modelo}`;
        celularId = celular.id;
        costoUnitario = celular.costo;
      } else {
        const pantallas = manager.getRepository(Pantalla);
        const pantalla = await pantallas.findOne({
          where: { codigo: datos.productoCodigo, activo: true, fechaBaja: IsNull() },
          lock: { mode: 'pessimistic_write' },
        });
        if (!pantalla) throw new NotFoundException('Pantalla activa no encontrada.');
        if (pantalla.stock < datos.cantidad) throw new ConflictException('No hay existencias suficientes para completar la venta.');
        pantalla.stock -= datos.cantidad;
        await pantallas.save(pantalla);
        producto = pantalla;
        tipoItem = 'pantalla';
        descripcion = `${pantalla.marca} ${pantalla.modelo}`;
        pantallaId = pantalla.id;
        costoUnitario = pantalla.costo;
      }

      const repositorioVentas = manager.getRepository(Venta);
      const venta = await repositorioVentas.save(repositorioVentas.create({
        codigo: `TMP-${crypto.randomUUID().slice(0, 16)}`,
        clienteId: cliente.id,
        vendedorUsuarioId: vendedor.id,
        estado: 'completada',
        subtotal: total,
        descuento: 0,
        total,
        notas: datos.notas || null,
      }));
      venta.codigo = `VTA-${venta.id.padStart(5, '0')}`;
      await repositorioVentas.save(venta);

      const items = manager.getRepository(ItemVenta);
      const item = await items.save(items.create({
        ventaId: venta.id,
        tipoItem,
        celularId,
        pantallaId,
        descripcion,
        cantidad: datos.cantidad,
        precioUnitario: datos.precioUnitario,
        costoUnitario,
        totalLinea: total,
      }));

      const pagos = manager.getRepository(PagoVenta);
      await pagos.save(datos.pagos.map((pago) => pagos.create({
        ventaId: venta.id,
        metodo: pago.metodo,
        monto: pago.monto,
        referencia: pago.referencia || null,
      })));

      const movimientos = manager.getRepository(MovimientoInventario);
      await movimientos.save(movimientos.create({
        tipoItem,
        celularId,
        pantallaId,
        tipoMovimiento: 'venta',
        diferenciaCantidad: -datos.cantidad,
        motivo: `Venta ${venta.codigo}`,
        itemVentaId: item.id,
        creadoPorUsuarioId: vendedor.id,
      }));

      return { codigo: venta.codigo, productoCodigo: producto.codigo };
    });

    return this.obtener(codigo.codigo);
  }

  async obtener(codigo: string) {
    const venta = await this.ventas.findOne({
      where: { codigo },
      relations: {
        cliente: true,
        vendedor: true,
        items: { celular: true, pantalla: true },
        pagos: true,
      },
    });
    if (!venta) throw new NotFoundException('Venta no encontrada.');
    return this.presentar(venta);
  }

  private presentar(venta: Venta) {
    const item = venta.items[0];
    const producto = item?.celular ?? item?.pantalla;
    return {
      codigo: venta.codigo,
      estado: venta.estado,
      fechaVenta: venta.fechaVenta.toISOString(),
      cliente: venta.cliente ? {
        codigo: venta.cliente.codigo,
        nombre: venta.cliente.nombre,
        telefono: venta.cliente.telefono,
      } : null,
      vendedor: venta.vendedor.nombreUsuario,
      subtotal: venta.subtotal,
      descuento: venta.descuento,
      total: venta.total,
      notas: venta.notas,
      items: venta.items.map((linea) => ({
        tipoItem: linea.tipoItem,
        productoCodigo: linea.celular?.codigo ?? linea.pantalla?.codigo ?? '',
        descripcion: linea.descripcion,
        cantidad: linea.cantidad,
        precioUnitario: linea.precioUnitario,
        totalLinea: linea.totalLinea,
      })),
      pagos: venta.pagos
        .sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }))
        .map((pago) => ({ metodo: pago.metodo, monto: pago.monto, referencia: pago.referencia })),
      inventario: item ? {
        tipoItem: item.tipoItem,
        productoCodigo: producto?.codigo ?? '',
        estado: item.celular?.estado,
        stock: item.pantalla?.stock,
      } : null,
    };
  }
}
