import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, type Relation } from 'typeorm';
import { Pantalla } from './pantalla.entity.js';

@Entity({ name: 'fotos_pantallas' })
export class FotoPantalla {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id: string;

  @Column({ name: 'pantalla_id', type: 'bigint', unsigned: true })
  pantallaId: string;

  @ManyToOne(() => Pantalla, (pantalla) => pantalla.fotos, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'pantalla_id' })
  pantalla: Relation<Pantalla>;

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

  @CreateDateColumn({ name: 'fecha_registro', type: 'datetime', precision: 3 })
  fechaRegistro: Date;
}
