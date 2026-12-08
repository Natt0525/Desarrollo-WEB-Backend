import { Column, CreateDateColumn, DeleteDateColumn, Entity, JoinColumn, ManyToOne, OneToOne, PrimaryGeneratedColumn, UpdateDateColumn, type Relation } from 'typeorm';
import { Tecnico } from '../tecnicos/tecnico.entity.js';
import { ComisionTecnico } from './comision-tecnico.entity.js';
import { OrdenReparacion } from './orden-reparacion.entity.js';

const decimalANumero = { to: (valor: number | null) => valor, from: (valor: string | null) => valor === null ? null : Number(valor) };

@Entity({ name: 'trabajos_reparacion' })
export class TrabajoReparacion {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true }) id: string;
  @Column({ name: 'orden_reparacion_id', type: 'bigint', unsigned: true }) ordenId: string;
  @ManyToOne(() => OrdenReparacion, (orden) => orden.trabajos) @JoinColumn({ name: 'orden_reparacion_id' }) orden: Relation<OrdenReparacion>;
  @Column({ name: 'tecnico_id', type: 'bigint', unsigned: true, nullable: true }) tecnicoId: string | null;
  @ManyToOne(() => Tecnico, { nullable: true }) @JoinColumn({ name: 'tecnico_id' }) tecnico: Relation<Tecnico | null>;
  @Column({ type: 'varchar', length: 500 }) descripcion: string;
  @Column({ type: 'text', nullable: true }) diagnostico: string | null;
  @Column({ type: 'enum', enum: ['pendiente', 'asignado', 'en_progreso', 'completado', 'cancelado'] }) estado: 'pendiente' | 'asignado' | 'en_progreso' | 'completado' | 'cancelado';
  @Column({ name: 'precio_aprobado', type: 'decimal', precision: 12, scale: 2, nullable: true, transformer: decimalANumero }) precio: number | null;
  @Column({ name: 'costo_repuesto', type: 'decimal', precision: 12, scale: 2, nullable: true, transformer: decimalANumero }) capital: number | null;
  @Column({ name: 'fecha_inicio', type: 'datetime', precision: 3, nullable: true }) fechaInicio: Date | null;
  @Column({ name: 'fecha_finalizacion', type: 'datetime', precision: 3, nullable: true }) fechaFinalizacion: Date | null;
  @OneToOne(() => ComisionTecnico, (comision) => comision.trabajo) comision: Relation<ComisionTecnico | null>;
  @CreateDateColumn({ name: 'fecha_registro', type: 'datetime', precision: 3 }) fechaRegistro: Date;
  @UpdateDateColumn({ name: 'fecha_actualizacion', type: 'datetime', precision: 3 }) fechaActualizacion: Date;
  @DeleteDateColumn({ name: 'fecha_baja', type: 'datetime', precision: 3 }) fechaBaja: Date | null;
}
