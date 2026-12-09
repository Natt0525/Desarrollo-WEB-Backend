import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, type Relation } from 'typeorm';
import { OrdenReparacion } from '../ganancias/orden-reparacion.entity.js';

@Entity({ name: 'fotos_ordenes_reparacion' })
export class FotoOrden {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true }) id: string;
  @Column({ name: 'orden_reparacion_id', type: 'bigint', unsigned: true }) ordenId: string;
  @ManyToOne(() => OrdenReparacion, { onDelete: 'CASCADE' }) @JoinColumn({ name: 'orden_reparacion_id' }) orden: Relation<OrdenReparacion>;
  @Column({ type: 'enum', enum: ['recepcion', 'diagnostico', 'interna', 'entrega'] }) tipo: 'recepcion' | 'diagnostico' | 'interna' | 'entrega';
  @Column({ name: 'ruta_almacenamiento', type: 'varchar', length: 500 }) ruta: string;
  @Column({ name: 'nombre_original', type: 'varchar', length: 255 }) nombreOriginal: string;
  @Column({ name: 'tipo_mime', type: 'varchar', length: 100 }) tipoMime: string;
  @Column({ name: 'tamano_bytes', type: 'bigint', unsigned: true, transformer: { to: (valor: number) => valor, from: Number } }) tamano: number;
  @Column({ name: 'es_privada', type: 'boolean', default: true }) esPrivada: boolean;
  @CreateDateColumn({ name: 'fecha_registro', type: 'datetime', precision: 3 }) fechaRegistro: Date;
}
