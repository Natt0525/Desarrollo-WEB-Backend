import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { CompatibilidadPantalla } from './compatibilidad-pantalla.entity.js';
import { Proveedor } from './proveedor.entity.js';
import { FotoPantalla } from './foto-pantalla.entity.js';

export type TecnologiaPantalla = 'LCD' | 'Incell' | 'AMOLED';
type TecnologiaPersistida = 'lcd' | 'incell' | 'amoled';

const tecnologiaPersistida: Record<TecnologiaPantalla, TecnologiaPersistida> = {
  LCD: 'lcd',
  Incell: 'incell',
  AMOLED: 'amoled',
};
const tecnologiaPublica: Record<TecnologiaPersistida, TecnologiaPantalla> = {
  lcd: 'LCD',
  incell: 'Incell',
  amoled: 'AMOLED',
};
const decimalANumero = {
  to: (valor: number) => valor,
  from: (valor: string) => Number(valor),
};

@Entity({ name: 'pantallas' })
export class Pantalla {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id: string;

  @Column({ name: 'codigo', type: 'varchar', length: 20, unique: true })
  codigo: string;

  @Column({ name: 'proveedor_id', type: 'bigint', unsigned: true, nullable: true })
  proveedorId: string | null;

  @ManyToOne(() => Proveedor, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'proveedor_id' })
  proveedor: Proveedor | null;

  @Column({ name: 'marca', type: 'varchar', length: 100 })
  marca: string;

  @Column({ name: 'modelo', type: 'varchar', length: 160 })
  modelo: string;

  @Column({
    name: 'tecnologia',
    type: 'enum',
    enum: ['lcd', 'incell', 'amoled'],
    transformer: {
      to: (valor: TecnologiaPantalla) => tecnologiaPersistida[valor],
      from: (valor: TecnologiaPersistida) => tecnologiaPublica[valor],
    },
  })
  tecnologia: TecnologiaPantalla;

  @Column({ name: 'tiene_marco', type: 'boolean', default: false })
  tieneMarco: boolean;

  @Column({ name: 'panel_original_con_vidrio_cambiado', type: 'boolean', default: false })
  panelOriginal: boolean;

  @Column({ name: 'calidad', type: 'varchar', length: 120 })
  calidad: string;

  @Column({ name: 'stock', type: 'int', unsigned: true, default: 0 })
  stock: number;

  @Column({ name: 'precio_venta', type: 'decimal', precision: 12, scale: 2, transformer: decimalANumero })
  precio: number;

  @Column({ name: 'costo_unitario', type: 'decimal', precision: 12, scale: 2, transformer: decimalANumero })
  costo: number;

  @Column({ name: 'cobertura_garantia', type: 'varchar', length: 255, nullable: true })
  garantia: string | null;

  @Column({ name: 'ubicacion', type: 'varchar', length: 120, nullable: true })
  ubicacion: string | null;

  @Column({ name: 'notas_internas', type: 'text', nullable: true })
  notas: string | null;

  @Column({ name: 'activo', type: 'boolean', default: true })
  activo: boolean;

  @OneToMany(() => CompatibilidadPantalla, (compatibilidad) => compatibilidad.pantalla)
  compatibilidades: CompatibilidadPantalla[];

  @OneToMany(() => FotoPantalla, (foto) => foto.pantalla)
  fotos: FotoPantalla[];

  @CreateDateColumn({ name: 'fecha_registro', type: 'datetime', precision: 3 })
  fechaRegistro: Date;

  @UpdateDateColumn({ name: 'fecha_actualizacion', type: 'datetime', precision: 3 })
  fechaActualizacion: Date;

  @DeleteDateColumn({ name: 'fecha_baja', type: 'datetime', precision: 3 })
  fechaBaja: Date | null;
}
