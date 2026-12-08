import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import PDFDocument from 'pdfkit';
import { Repository } from 'typeorm';
import { TrabajoReparacion } from '../ganancias/trabajo-reparacion.entity.js';
import { Venta } from '../ventas/ventas.entities.js';

type PuntoDiario = {
  fecha: string;
  ingresos: number;
  costos: number;
  comisiones: number;
  resultado: number;
  operaciones: number;
};

const redondear = (valor: number) => Math.round((valor + Number.EPSILON) * 100) / 100;
const dinero = (valor: number) => `Bs ${valor.toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

@Injectable()
export class ReportesService {
  constructor(
    @InjectRepository(TrabajoReparacion) private readonly trabajos: Repository<TrabajoReparacion>,
    @InjectRepository(Venta) private readonly ventas: Repository<Venta>,
  ) {}

  async resumen(mes: string) {
    const inicio = new Date(`${mes}-01T00:00:00.000Z`);
    const fin = new Date(inicio);
    fin.setUTCMonth(fin.getUTCMonth() + 1);

    const [trabajos, ventas] = await Promise.all([
      this.trabajos.createQueryBuilder('trabajo')
        .leftJoinAndSelect('trabajo.comision', 'comision')
        .where('trabajo.estado = :estado', { estado: 'completado' })
        .andWhere('trabajo.fecha_baja IS NULL')
        .andWhere('trabajo.fecha_finalizacion >= :inicio AND trabajo.fecha_finalizacion < :fin', { inicio, fin })
        .getMany(),
      this.ventas.createQueryBuilder('venta')
        .leftJoinAndSelect('venta.items', 'item')
        .where('venta.estado = :estado', { estado: 'completada' })
        .andWhere('venta.fecha_venta >= :inicio AND venta.fecha_venta < :fin', { inicio, fin })
        .getMany(),
    ]);

    const reparaciones = trabajos.reduce((total, trabajo) => {
      total.ingresos += trabajo.precio ?? 0;
      total.costos += trabajo.capital ?? 0;
      total.comisiones += trabajo.comision?.monto ?? 0;
      return total;
    }, { cantidad: trabajos.length, ingresos: 0, costos: 0, comisiones: 0 });

    const inventario = ventas.reduce((total, venta) => {
      total.ingresos += venta.total;
      total.costos += venta.items.reduce((suma, item) => suma + item.costoUnitario * item.cantidad, 0);
      return total;
    }, { cantidad: ventas.length, ingresos: 0, costos: 0 });

    const puntos = new Map<string, PuntoDiario>();
    const obtenerPunto = (fecha: Date) => {
      const clave = fecha.toISOString().slice(0, 10);
      const existente = puntos.get(clave);
      if (existente) return existente;
      const nuevo: PuntoDiario = { fecha: clave, ingresos: 0, costos: 0, comisiones: 0, resultado: 0, operaciones: 0 };
      puntos.set(clave, nuevo);
      return nuevo;
    };

    for (const trabajo of trabajos) {
      const punto = obtenerPunto(trabajo.fechaFinalizacion ?? trabajo.fechaRegistro);
      punto.ingresos += trabajo.precio ?? 0;
      punto.costos += trabajo.capital ?? 0;
      punto.comisiones += trabajo.comision?.monto ?? 0;
      punto.operaciones += 1;
    }
    for (const venta of ventas) {
      const punto = obtenerPunto(venta.fechaVenta);
      punto.ingresos += venta.total;
      punto.costos += venta.items.reduce((suma, item) => suma + item.costoUnitario * item.cantidad, 0);
      punto.operaciones += 1;
    }

    const ingresos = reparaciones.ingresos + inventario.ingresos;
    const costos = reparaciones.costos + inventario.costos;
    const comisiones = reparaciones.comisiones;
    const serieDiaria = [...puntos.values()].sort((a, b) => a.fecha.localeCompare(b.fecha)).map((punto) => ({
      ...punto,
      ingresos: redondear(punto.ingresos),
      costos: redondear(punto.costos),
      comisiones: redondear(punto.comisiones),
      resultado: redondear(punto.ingresos - punto.costos - punto.comisiones),
    }));

    return {
      mes,
      generadoEn: new Date().toISOString(),
      totales: {
        ingresos: redondear(ingresos),
        costos: redondear(costos),
        comisiones: redondear(comisiones),
        gananciaBruta: redondear(ingresos - costos),
        resultadoNeto: redondear(ingresos - costos - comisiones),
        operaciones: trabajos.length + ventas.length,
      },
      reparaciones: {
        ...reparaciones,
        ingresos: redondear(reparaciones.ingresos),
        costos: redondear(reparaciones.costos),
        comisiones: redondear(reparaciones.comisiones),
        resultadoNeto: redondear(reparaciones.ingresos - reparaciones.costos - reparaciones.comisiones),
      },
      inventario: {
        ...inventario,
        ingresos: redondear(inventario.ingresos),
        costos: redondear(inventario.costos),
        resultadoNeto: redondear(inventario.ingresos - inventario.costos),
      },
      serieDiaria,
    };
  }

  async pdf(mes: string) {
    const reporte = await this.resumen(mes);
    const documento = new PDFDocument({ size: 'A4', margin: 46, info: { Title: `Reporte mensual ${mes}`, Author: 'ZION TECH' } });
    const fragmentos: Buffer[] = [];
    documento.on('data', (fragmento: Buffer) => fragmentos.push(fragmento));
    const finalizado = new Promise<Buffer>((resolver, rechazar) => {
      documento.on('end', () => resolver(Buffer.concat(fragmentos)));
      documento.on('error', rechazar);
    });

    documento.rect(0, 0, 595.28, 92).fill('#111827');
    documento.fillColor('#ffffff').font('Helvetica-Bold').fontSize(22).text('ZION TECH', 46, 30);
    documento.font('Helvetica').fontSize(11).fillColor('#b9c7e8').text(`Reporte mensual de resultados · ${mes}`, 46, 60);
    documento.fillColor('#111827').font('Helvetica-Bold').fontSize(16).text('Resumen general', 46, 122);

    const tarjetas = [
      ['Ingresos', reporte.totales.ingresos],
      ['Costos', reporte.totales.costos],
      ['Comisiones', reporte.totales.comisiones],
      ['Resultado neto', reporte.totales.resultadoNeto],
    ] as const;
    tarjetas.forEach(([etiqueta, valor], indice) => {
      const x = 46 + (indice % 2) * 252;
      const y = 154 + Math.floor(indice / 2) * 64;
      documento.rect(x, y, 238, 50).fillAndStroke('#f3f5f8', '#d7dde7');
      documento.fillColor('#5c6678').font('Helvetica').fontSize(9).text(etiqueta, x + 12, y + 10);
      documento.fillColor(valor < 0 ? '#9b2c2c' : '#172554').font('Helvetica-Bold').fontSize(15).text(dinero(valor), x + 12, y + 26);
    });

    documento.fillColor('#111827').font('Helvetica-Bold').fontSize(14).text('Origen de los resultados', 46, 302);
    documento.font('Helvetica').fontSize(10).fillColor('#303846');
    documento.text(`Reparaciones: ${reporte.reparaciones.cantidad} · Ingresos ${dinero(reporte.reparaciones.ingresos)} · Resultado neto ${dinero(reporte.reparaciones.resultadoNeto)}`, 46, 330);
    documento.text(`Ventas de inventario: ${reporte.inventario.cantidad} · Ingresos ${dinero(reporte.inventario.ingresos)} · Resultado neto ${dinero(reporte.inventario.resultadoNeto)}`, 46, 350);

    documento.font('Helvetica-Bold').fontSize(14).fillColor('#111827').text('Detalle diario', 46, 390);
    let y = 420;
    documento.rect(46, y, 503, 24).fill('#2447b8');
    documento.fillColor('#ffffff').font('Helvetica-Bold').fontSize(9)
      .text('Fecha', 56, y + 8).text('Operaciones', 145, y + 8).text('Ingresos', 245, y + 8).text('Costos', 345, y + 8).text('Resultado', 445, y + 8);
    y += 24;
    if (!reporte.serieDiaria.length) {
      documento.fillColor('#5c6678').font('Helvetica').fontSize(10).text('No hay operaciones registradas en este mes.', 56, y + 14);
    }
    for (const punto of reporte.serieDiaria) {
      if (y > 740) {
        documento.addPage();
        y = 50;
      }
      documento.rect(46, y, 503, 25).fillAndStroke(y % 50 === 0 ? '#f7f8fa' : '#ffffff', '#e1e5eb');
      documento.fillColor('#303846').font('Helvetica').fontSize(8.5)
        .text(punto.fecha, 56, y + 8).text(String(punto.operaciones), 145, y + 8)
        .text(dinero(punto.ingresos), 245, y + 8).text(dinero(punto.costos), 345, y + 8)
        .text(dinero(punto.resultado), 445, y + 8);
      y += 25;
    }

    documento.font('Helvetica').fontSize(8).fillColor('#697386')
      .text(`Generado el ${new Date(reporte.generadoEn).toLocaleString('es-BO')} · Datos obtenidos de ZION TECH`, 46, 790, { align: 'center', width: 503 });
    documento.end();
    return finalizado;
  }
}
