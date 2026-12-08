import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import type { Relation } from 'typeorm';
import { Usuario } from '../autenticacion/autenticacion.entities.js';
import { Celular } from '../celulares/celular.entity.js';
import { Cliente } from '../clientes/cliente.entity.js';
import { Pantalla } from '../pantallas/pantalla.entity.js';

const decimalANumero = {
  to: (valor: number) => valor,
  from: (valor: string) => Number(valor),
};

export type MetodoPagoVenta = 'efectivo' | 'qr' | 'transferencia' | 'tarjeta' | 'otro';
export type TipoItemVenta = 'celular_usado' | 'pantalla';

@Entity({ name: 'ventas' })
export class Venta {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true }) id: string;
  @Column({ length: 20, unique: true }) codigo: string;
  @Column({ name: 'cliente_id', type: 'bigint', unsigned: true, nullable: true }) clienteId: string | null;
  @ManyToOne(() => Cliente, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'cliente_id' }) cliente: Relation<Cliente | null>;
  @Column({ name: 'vendedor_usuario_id', type: 'bigint', unsigned: true }) vendedorUsuarioId: string;
  @ManyToOne(() => Usuario) @JoinColumn({ name: 'vendedor_usuario_id' }) vendedor: Relation<Usuario>;
  @Column({ type: 'enum', enum: ['completada', 'cancelada', 'reembolsada'], default: 'completada' })
  estado: 'completada' | 'cancelada' | 'reembolsada';
  @Column({ type: 'decimal', precision: 12, scale: 2, transformer: decimalANumero }) subtotal: number;
  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0, transformer: decimalANumero }) descuento: number;
  @Column({ type: 'decimal', precision: 12, scale: 2, transformer: decimalANumero }) total: number;
  @CreateDateColumn({ name: 'fecha_venta', type: 'datetime', precision: 3 }) fechaVenta: Date;
  @Column({ type: 'text', nullable: true }) notas: string | null;
  @CreateDateColumn({ name: 'fecha_registro', type: 'datetime', precision: 3 }) fechaRegistro: Date;
  @OneToMany(() => ItemVenta, (item) => item.venta) items: Relation<ItemVenta[]>;
  @OneToMany(() => PagoVenta, (pago) => pago.venta) pagos: Relation<PagoVenta[]>;
}

@Entity({ name: 'items_venta' })
export class ItemVenta {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true }) id: string;
  @Column({ name: 'venta_id', type: 'bigint', unsigned: true }) ventaId: string;
  @ManyToOne(() => Venta, (venta) => venta.items) @JoinColumn({ name: 'venta_id' }) venta: Relation<Venta>;
  @Column({ name: 'tipo_item', type: 'enum', enum: ['celular_usado', 'pantalla'] }) tipoItem: TipoItemVenta;
  @Column({ name: 'celular_usado_id', type: 'bigint', unsigned: true, nullable: true }) celularId: string | null;
  @ManyToOne(() => Celular, { nullable: true }) @JoinColumn({ name: 'celular_usado_id' }) celular: Relation<Celular | null>;
  @Column({ name: 'pantalla_id', type: 'bigint', unsigned: true, nullable: true }) pantallaId: string | null;
  @ManyToOne(() => Pantalla, { nullable: true }) @JoinColumn({ name: 'pantalla_id' }) pantalla: Relation<Pantalla | null>;
  @Column({ length: 255 }) descripcion: string;
  @Column({ type: 'int', unsigned: true }) cantidad: number;
  @Column({ name: 'precio_unitario', type: 'decimal', precision: 12, scale: 2, transformer: decimalANumero }) precioUnitario: number;
  @Column({ name: 'costo_unitario', type: 'decimal', precision: 12, scale: 2, transformer: decimalANumero }) costoUnitario: number;
  @Column({ name: 'total_linea', type: 'decimal', precision: 12, scale: 2, transformer: decimalANumero }) totalLinea: number;
}

@Entity({ name: 'pagos_venta' })
export class PagoVenta {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true }) id: string;
  @Column({ name: 'venta_id', type: 'bigint', unsigned: true }) ventaId: string;
  @ManyToOne(() => Venta, (venta) => venta.pagos) @JoinColumn({ name: 'venta_id' }) venta: Relation<Venta>;
  @Column({ type: 'enum', enum: ['efectivo', 'qr', 'transferencia', 'tarjeta', 'otro'] }) metodo: MetodoPagoVenta;
  @Column({ type: 'decimal', precision: 12, scale: 2, transformer: decimalANumero }) monto: number;
  @Column({ type: 'varchar', length: 120, nullable: true }) referencia: string | null;
  @CreateDateColumn({ name: 'fecha_pago', type: 'datetime', precision: 3 }) fechaPago: Date;
}

@Entity({ name: 'movimientos_inventario' })
export class MovimientoInventario {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true }) id: string;
  @Column({ name: 'tipo_item', type: 'enum', enum: ['celular_usado', 'pantalla'] }) tipoItem: TipoItemVenta;
  @Column({ name: 'celular_usado_id', type: 'bigint', unsigned: true, nullable: true }) celularId: string | null;
  @Column({ name: 'pantalla_id', type: 'bigint', unsigned: true, nullable: true }) pantallaId: string | null;
  @Column({ name: 'tipo_movimiento', type: 'enum', enum: ['inicial', 'compra', 'venta', 'devolucion', 'correccion', 'reserva', 'liberacion_reserva'] })
  tipoMovimiento: 'inicial' | 'compra' | 'venta' | 'devolucion' | 'correccion' | 'reserva' | 'liberacion_reserva';
  @Column({ name: 'diferencia_cantidad', type: 'int' }) diferenciaCantidad: number;
  @Column({ length: 255 }) motivo: string;
  @Column({ name: 'item_venta_id', type: 'bigint', unsigned: true, nullable: true }) itemVentaId: string | null;
  @Column({ name: 'creado_por_usuario_id', type: 'bigint', unsigned: true }) creadoPorUsuarioId: string;
  @CreateDateColumn({ name: 'fecha_registro', type: 'datetime', precision: 3 }) fechaRegistro: Date;
}
