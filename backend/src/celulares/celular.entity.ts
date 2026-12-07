import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { RevisionCelular } from './revision-celular.entity.js';
import { FotoCelular } from './foto-celular.entity.js';

export type EstadoCelular = 'Disponible' | 'Reservado' | 'Vendido';
type EstadoPersistido = 'disponible' | 'reservado' | 'vendido';

const estadoPersistido: Record<EstadoCelular, EstadoPersistido> = {
  Disponible: 'disponible',
  Reservado: 'reservado',
  Vendido: 'vendido',
};

const estadoPublico: Record<EstadoPersistido, EstadoCelular> = {
  disponible: 'Disponible',
  reservado: 'Reservado',
  vendido: 'Vendido',
};

const decimalANumero = {
  to: (valor: number) => valor,
  from: (valor: string) => Number(valor),
};

@Entity({ name: 'celulares_usados' })
export class Celular {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id: string;

  @Column({ name: 'codigo', type: 'varchar', length: 20, unique: true })
  codigo: string;

  @Column({ name: 'marca', type: 'varchar', length: 100 })
  marca: string;

  @Column({ name: 'modelo', type: 'varchar', length: 160 })
  modelo: string;

  @Column({ name: 'imei', type: 'char', length: 15, unique: true })
  imei: string;

  @Column({ name: 'ram', type: 'varchar', length: 50 })
  ram: string;

  @Column({ name: 'almacenamiento', type: 'varchar', length: 50 })
  almacenamiento: string;

  @Column({ name: 'color', type: 'varchar', length: 80 })
  color: string;

  @Column({ name: 'estado_estetico', type: 'varchar', length: 120 })
  estadoEstetico: string;

  @Column({ name: 'salud_bateria', type: 'tinyint', unsigned: true, nullable: true })
  bateria: number | null;

  @Column({ name: 'red', type: 'varchar', length: 80, nullable: true })
  red: string | null;

  @Column({ name: 'accesorios', type: 'varchar', length: 255, nullable: true })
  accesorios: string | null;

  @Column({ name: 'garantia', type: 'varchar', length: 120, nullable: true })
  garantia: string | null;

  @Column({
    name: 'costo_compra',
    type: 'decimal',
    precision: 12,
    scale: 2,
    transformer: decimalANumero,
  })
  costo: number;

  @Column({
    name: 'precio_venta',
    type: 'decimal',
    precision: 12,
    scale: 2,
    transformer: decimalANumero,
  })
  precio: number;

  @Column({
    name: 'estado',
    type: 'enum',
    enum: ['disponible', 'reservado', 'vendido'],
    default: 'disponible',
    transformer: {
      to: (valor: EstadoCelular) => estadoPersistido[valor],
      from: (valor: EstadoPersistido) => estadoPublico[valor],
    },
  })
  estado: EstadoCelular;

  @Column({ name: 'notas_internas', type: 'text', nullable: true })
  notas: string | null;

  @Column({ name: 'activo', type: 'boolean', default: true })
  activo: boolean;

  @OneToMany(() => RevisionCelular, (revision) => revision.celular)
  revisiones: RevisionCelular[];

  @OneToMany(() => FotoCelular, (foto) => foto.celular)
  fotos: FotoCelular[];

  @CreateDateColumn({ name: 'fecha_registro', type: 'datetime', precision: 3 })
  fechaRegistro: Date;

  @UpdateDateColumn({ name: 'fecha_actualizacion', type: 'datetime', precision: 3 })
  fechaActualizacion: Date;

  @DeleteDateColumn({ name: 'fecha_baja', type: 'datetime', precision: 3 })
  fechaBaja: Date | null;
}
