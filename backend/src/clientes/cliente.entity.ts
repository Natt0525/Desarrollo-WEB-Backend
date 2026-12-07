import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity({ name: 'clientes' })
export class Cliente {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id: string;

  @Column({ name: 'codigo', type: 'varchar', length: 20, unique: true })
  codigo: string;

  @Column({ name: 'nombre_completo', type: 'varchar', length: 160 })
  nombre: string;

  @Column({ name: 'telefono', type: 'varchar', length: 30 })
  telefono: string;

  @Column({ name: 'correo', type: 'varchar', length: 190, nullable: true })
  correo: string | null;

  @Column({ name: 'direccion', type: 'varchar', length: 255, nullable: true })
  direccion: string | null;

  @Column({ name: 'modelo_celular', type: 'varchar', length: 160, nullable: true })
  modeloCelular: string | null;

  @Column({ name: 'activo', type: 'boolean', default: true })
  activo: boolean;

  @CreateDateColumn({ name: 'fecha_registro', type: 'datetime', precision: 3 })
  fechaRegistro: Date;

  @UpdateDateColumn({ name: 'fecha_actualizacion', type: 'datetime', precision: 3 })
  fechaActualizacion: Date;

  @DeleteDateColumn({ name: 'fecha_baja', type: 'datetime', precision: 3 })
  fechaBaja: Date | null;
}
