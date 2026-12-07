import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, type Relation } from 'typeorm';
import { Celular } from './celular.entity.js';

@Entity({ name: 'fotos_celulares_usados' })
export class FotoCelular {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id: string;

  @Column({ name: 'celular_usado_id', type: 'bigint', unsigned: true })
  celularId: string;

  @ManyToOne(() => Celular, (celular) => celular.fotos, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'celular_usado_id' })
  celular: Relation<Celular>;

  @Column({ name: 'ruta_almacenamiento', type: 'varchar', length: 500 })
  ruta: string;

  @Column({ name: 'nombre_original', type: 'varchar', length: 255 })
  nombreOriginal: string;

  @Column({ name: 'tipo_mime', type: 'varchar', length: 100 })
  tipoMime: string;

  @Column({ name: 'tamano_bytes', type: 'bigint', unsigned: true, transformer: { to: (valor: number) => valor, from: Number } })
  tamano: number;

  @Column({ name: 'posicion', type: 'tinyint', unsigned: true })
  posicion: number;

  @Column({ name: 'es_privada', type: 'boolean', default: false })
  esPrivada: boolean;

  @CreateDateColumn({ name: 'fecha_registro', type: 'datetime', precision: 3 })
  fechaRegistro: Date;
}
