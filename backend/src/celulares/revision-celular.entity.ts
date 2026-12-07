import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, type Relation } from 'typeorm';
import { Celular } from './celular.entity.js';

export type ComponenteCelular = 'Glass' | 'Pantalla' | 'Batería';
export type ResultadoRevision =
  | 'Original'
  | 'Cambiado'
  | 'Reparado'
  | 'Pendiente de verificar';

type ComponentePersistido = 'vidrio' | 'pantalla' | 'bateria';
type ResultadoPersistido =
  | 'original'
  | 'cambiado'
  | 'reparado'
  | 'pendiente_verificacion';

const componentes: Record<ComponenteCelular, ComponentePersistido> = {
  Glass: 'vidrio',
  Pantalla: 'pantalla',
  Batería: 'bateria',
};
const componentesPublicos: Record<ComponentePersistido, ComponenteCelular> = {
  vidrio: 'Glass',
  pantalla: 'Pantalla',
  bateria: 'Batería',
};
const resultados: Record<ResultadoRevision, ResultadoPersistido> = {
  Original: 'original',
  Cambiado: 'cambiado',
  Reparado: 'reparado',
  'Pendiente de verificar': 'pendiente_verificacion',
};
const resultadosPublicos: Record<ResultadoPersistido, ResultadoRevision> = {
  original: 'Original',
  cambiado: 'Cambiado',
  reparado: 'Reparado',
  pendiente_verificacion: 'Pendiente de verificar',
};

@Entity({ name: 'revisiones_celulares_usados' })
export class RevisionCelular {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id: string;

  @Column({ name: 'celular_usado_id', type: 'bigint', unsigned: true })
  celularId: string;

  @ManyToOne(() => Celular, (celular) => celular.revisiones, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'celular_usado_id' })
  celular: Relation<Celular>;

  @Column({
    name: 'componente',
    type: 'enum',
    enum: ['vidrio', 'pantalla', 'bateria'],
    transformer: {
      to: (valor: ComponenteCelular) => componentes[valor],
      from: (valor: ComponentePersistido) => componentesPublicos[valor],
    },
  })
  componente: ComponenteCelular;

  @Column({
    name: 'resultado',
    type: 'enum',
    enum: ['original', 'cambiado', 'reparado', 'pendiente_verificacion'],
    transformer: {
      to: (valor: ResultadoRevision) => resultados[valor],
      from: (valor: ResultadoPersistido) => resultadosPublicos[valor],
    },
  })
  resultado: ResultadoRevision;

  @Column({ name: 'notas', type: 'varchar', length: 255, nullable: true })
  notas: string | null;
}
