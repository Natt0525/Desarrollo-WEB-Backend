import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, type Relation } from 'typeorm';
import { Pantalla } from './pantalla.entity.js';

@Entity({ name: 'compatibilidades_pantallas' })
export class CompatibilidadPantalla {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id: string;

  @Column({ name: 'pantalla_id', type: 'bigint', unsigned: true })
  pantallaId: string;

  @ManyToOne(() => Pantalla, (pantalla) => pantalla.compatibilidades, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'pantalla_id' })
  pantalla: Relation<Pantalla>;

  @Column({ name: 'marca_compatible', type: 'varchar', length: 100 })
  marca: string;

  @Column({ name: 'modelo_compatible', type: 'varchar', length: 160 })
  modelo: string;

  @Column({ name: 'codigo_modelo', type: 'varchar', length: 100, nullable: true })
  codigoModelo: string | null;
}
