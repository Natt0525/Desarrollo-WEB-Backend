import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

export type EspecialidadPersistida =
  | 'microsoldadura'
  | 'hardware'
  | 'software';

export type EspecialidadTecnica =
  | 'Microsoldadura'
  | 'Hardware'
  | 'Software';

const especialidadPersistida: Record<
  EspecialidadTecnica,
  EspecialidadPersistida
> = {
  Microsoldadura: 'microsoldadura',
  Hardware: 'hardware',
  Software: 'software',
};

const especialidadPublica: Record<
  EspecialidadPersistida,
  EspecialidadTecnica
> = {
  microsoldadura: 'Microsoldadura',
  hardware: 'Hardware',
  software: 'Software',
};

@Entity({ name: 'tecnicos' })
export class Tecnico {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id: string;

  @Column({ name: 'codigo', type: 'varchar', length: 20, unique: true })
  codigo: string;

  @Column({ name: 'usuario_id', type: 'bigint', unsigned: true, nullable: true })
  usuarioId: string | null;

  @Column({ name: 'nombre_completo', type: 'varchar', length: 160 })
  nombre: string;

  @Column({ name: 'cargo', type: 'varchar', length: 100 })
  cargo: string;

  @Column({
    name: 'especialidad',
    type: 'enum',
    enum: ['microsoldadura', 'hardware', 'software'],
    transformer: {
      to: (valor: EspecialidadTecnica) => especialidadPersistida[valor],
      from: (valor: EspecialidadPersistida) => especialidadPublica[valor],
    },
  })
  especialidad: EspecialidadTecnica;

  @Column({ name: 'turno', type: 'varchar', length: 80, nullable: true })
  turno: string | null;

  @Column({ name: 'activo', type: 'boolean', default: true })
  activo: boolean;

  @CreateDateColumn({ name: 'fecha_registro', type: 'datetime', precision: 3 })
  fechaRegistro: Date;

  @UpdateDateColumn({ name: 'fecha_actualizacion', type: 'datetime', precision: 3 })
  fechaActualizacion: Date;

  @DeleteDateColumn({ name: 'fecha_baja', type: 'datetime', precision: 3 })
  fechaBaja: Date | null;
}
