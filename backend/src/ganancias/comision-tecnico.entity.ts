import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, OneToOne, PrimaryGeneratedColumn, type Relation } from 'typeorm';
import { Tecnico } from '../tecnicos/tecnico.entity.js';
import { TrabajoReparacion } from './trabajo-reparacion.entity.js';

const decimalANumero = { to: (valor: number) => valor, from: Number };

@Entity({ name: 'comisiones_tecnicos' })
export class ComisionTecnico {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true }) id: string;
  @Column({ name: 'trabajo_reparacion_id', type: 'bigint', unsigned: true }) trabajoId: string;
  @OneToOne(() => TrabajoReparacion, (trabajo) => trabajo.comision) @JoinColumn({ name: 'trabajo_reparacion_id' }) trabajo: Relation<TrabajoReparacion>;
  @Column({ name: 'tecnico_id', type: 'bigint', unsigned: true }) tecnicoId: string;
  @ManyToOne(() => Tecnico) @JoinColumn({ name: 'tecnico_id' }) tecnico: Relation<Tecnico>;
  @Column({ name: 'ganancia_bruta', type: 'decimal', precision: 12, scale: 2, transformer: decimalANumero }) gananciaBruta: number;
  @Column({ name: 'porcentaje_comision', type: 'decimal', precision: 5, scale: 4, transformer: decimalANumero }) porcentaje: number;
  @Column({ name: 'monto_comision', type: 'decimal', precision: 12, scale: 2, transformer: decimalANumero }) monto: number;
  @Column({ type: 'enum', enum: ['pendiente', 'pagada', 'cancelada'] }) estado: 'pendiente' | 'pagada' | 'cancelada';
  @Column({ name: 'fecha_pago', type: 'datetime', precision: 3, nullable: true }) fechaPago: Date | null;
  @CreateDateColumn({ name: 'fecha_registro', type: 'datetime', precision: 3 }) fechaRegistro: Date;
}
