import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  JoinTable,
  ManyToMany,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('permisos')
export class Permiso {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true }) id: string;
  @Column({ length: 100 }) codigo: string;
  @Column({ length: 255 }) descripcion: string;
}

@Entity('roles')
export class Rol {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true }) id: string;
  @Column({ length: 50 }) nombre: string;
  @Column({ type: 'varchar', length: 255, nullable: true }) descripcion: string | null;
  @ManyToMany(() => Permiso, { eager: true })
  @JoinTable({
    name: 'roles_permisos',
    joinColumn: { name: 'rol_id' },
    inverseJoinColumn: { name: 'permiso_id' },
  })
  permisos: Permiso[];
}

@Entity('usuarios')
export class Usuario {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true }) id: string;
  @Column({ name: 'nombre_usuario', length: 80 }) nombreUsuario: string;
  @Column({ type: 'varchar', length: 190, nullable: true }) correo: string | null;
  @Column({ name: 'hash_contrasena', length: 255 }) hashContrasena: string;
  @Column({ name: 'fortaleza_contrasena', type: 'enum', enum: ['debil', 'intermedia', 'fuerte'] })
  fortalezaContrasena: 'debil' | 'intermedia' | 'fuerte';
  @Column({ name: 'intentos_fallidos', type: 'tinyint', unsigned: true, default: 0 }) intentosFallidos: number;
  @Column({ name: 'bloqueado_hasta', type: 'datetime', precision: 3, nullable: true }) bloqueadoHasta: Date | null;
  @Column({ type: 'boolean', default: true }) activo: boolean;
  @Column({ name: 'ultimo_acceso', type: 'datetime', precision: 3, nullable: true }) ultimoAcceso: Date | null;
  @Column({ name: 'fecha_baja', type: 'datetime', precision: 3, nullable: true }) fechaBaja: Date | null;
  @ManyToMany(() => Rol, { eager: true })
  @JoinTable({
    name: 'usuarios_roles',
    joinColumn: { name: 'usuario_id' },
    inverseJoinColumn: { name: 'rol_id' },
  })
  roles: Rol[];
}

@Entity('sesiones_usuario')
export class SesionUsuario {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true }) id: string;
  @Column({ name: 'usuario_id', type: 'bigint', unsigned: true }) usuarioId: string;
  @ManyToOne(() => Usuario, { eager: true, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'usuario_id' }) usuario: Usuario;
  @Column({ name: 'hash_token', length: 64 }) hashToken: string;
  @Column({ name: 'fecha_expiracion', type: 'datetime', precision: 3 }) fechaExpiracion: Date;
  @Column({ name: 'fecha_revocacion', type: 'datetime', precision: 3, nullable: true }) fechaRevocacion: Date | null;
  @Column({ name: 'direccion_ip', length: 45 }) direccionIp: string;
  @Column({ type: 'varchar', length: 512, nullable: true }) navegador: string | null;
}

@Entity('desafios_captcha')
export class DesafioCaptcha {
  @Column({ primary: true, length: 36 }) id: string;
  @Column({ name: 'hash_respuesta', length: 64 }) hashRespuesta: string;
  @Column({ name: 'fecha_expiracion', type: 'datetime', precision: 3 }) fechaExpiracion: Date;
  @Column({ name: 'fecha_uso', type: 'datetime', precision: 3, nullable: true }) fechaUso: Date | null;
}

@Entity('tokens_restablecimiento_contrasena')
export class TokenRestablecimiento {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true }) id: string;
  @Column({ name: 'usuario_id', type: 'bigint', unsigned: true }) usuarioId: string;
  @ManyToOne(() => Usuario, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'usuario_id' }) usuario: Usuario;
  @Column({ name: 'hash_token', length: 64 }) hashToken: string;
  @Column({ name: 'fecha_expiracion', type: 'datetime', precision: 3 }) fechaExpiracion: Date;
  @Column({ name: 'fecha_uso', type: 'datetime', precision: 3, nullable: true }) fechaUso: Date | null;
}

@Entity('registros_acceso')
export class RegistroAcceso {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true }) id: string;
  @Column({ name: 'usuario_id', type: 'bigint', unsigned: true, nullable: true }) usuarioId: string | null;
  @ManyToOne(() => Usuario, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'usuario_id' })
  usuario: Usuario | null;
  @Column({ name: 'usuario_intentado', type: 'varchar', length: 190, nullable: true }) usuarioIntentado: string | null;
  @Column({ type: 'enum', enum: ['inicio_exitoso', 'inicio_fallido', 'cierre_sesion', 'bloqueo', 'recuperacion_solicitada', 'recuperacion_completada'] })
  evento: 'inicio_exitoso' | 'inicio_fallido' | 'cierre_sesion' | 'bloqueo' | 'recuperacion_solicitada' | 'recuperacion_completada';
  @Column({ name: 'direccion_ip', length: 45 }) direccionIp: string;
  @Column({ type: 'varchar', length: 512, nullable: true }) navegador: string | null;
  @CreateDateColumn({ name: 'fecha_evento', type: 'datetime', precision: 3 }) fechaEvento: Date;
}
