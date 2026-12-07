import { Column, CreateDateColumn, DeleteDateColumn, Entity, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

@Entity({ name: 'proveedores' })
export class Proveedor {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id: string;

  @Column({ name: 'nombre', type: 'varchar', length: 160, unique: true })
  nombre: string;

  @Column({ name: 'telefono', type: 'varchar', length: 30, nullable: true })
  telefono: string | null;

  @Column({ name: 'notas', type: 'text', nullable: true })
  notas: string | null;

  @Column({ name: 'activo', type: 'boolean', default: true })
  activo: boolean;

  @CreateDateColumn({ name: 'fecha_registro', type: 'datetime', precision: 3 })
  fechaRegistro: Date;

  @UpdateDateColumn({ name: 'fecha_actualizacion', type: 'datetime', precision: 3 })
  fechaActualizacion: Date;

  @DeleteDateColumn({ name: 'fecha_baja', type: 'datetime', precision: 3 })
  fechaBaja: Date | null;
}
