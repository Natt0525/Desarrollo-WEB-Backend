import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import type {
  ActualizarClienteDto,
  ConsultarClientesDto,
  CrearClienteDto,
} from './clientes.schemas.js';
import { Cliente } from './cliente.entity.js';

@Injectable()
export class ClientesService {
  constructor(
    @InjectRepository(Cliente)
    private readonly clientes: Repository<Cliente>,
    private readonly dataSource: DataSource,
  ) {}

  async listar(consulta: ConsultarClientesDto) {
    const query = this.clientes
      .createQueryBuilder('cliente')
      .withDeleted()
      .orderBy('cliente.fechaRegistro', 'DESC');

    if (!consulta.incluirInactivos) {
      query.andWhere('cliente.activo = :activo', { activo: true });
      query.andWhere('cliente.fechaBaja IS NULL');
    }

    if (consulta.buscar) {
      query.andWhere(
        '(cliente.codigo LIKE :buscar OR cliente.nombre LIKE :buscar OR cliente.telefono LIKE :buscar OR cliente.correo LIKE :buscar OR cliente.direccion LIKE :buscar OR cliente.modeloCelular LIKE :buscar)',
        { buscar: `%${consulta.buscar}%` },
      );
    }

    return query.getMany();
  }

  async obtener(codigo: string) {
    const cliente = await this.clientes.findOne({
      where: { codigo },
      withDeleted: true,
    });

    if (!cliente) throw new NotFoundException('Cliente no encontrado.');
    return cliente;
  }

  async crear(datos: CrearClienteDto) {
    return this.dataSource.transaction(async (manager) => {
      const repositorio = manager.getRepository(Cliente);
      const cliente = repositorio.create({
        codigo: `TMP-${crypto.randomUUID().slice(0, 16)}`,
        nombre: datos.nombre,
        telefono: datos.telefono,
        correo: datos.correo || null,
        direccion: datos.direccion || null,
        modeloCelular: datos.modeloCelular || null,
        activo: true,
      });

      const guardado = await repositorio.save(cliente);
      guardado.codigo = `CL-${guardado.id.padStart(3, '0')}`;
      return repositorio.save(guardado);
    });
  }

  async actualizar(codigo: string, datos: ActualizarClienteDto) {
    const cliente = await this.obtener(codigo);
    if (datos.nombre !== undefined) cliente.nombre = datos.nombre;
    if (datos.telefono !== undefined) cliente.telefono = datos.telefono;
    if (datos.correo !== undefined) cliente.correo = datos.correo || null;
    if (datos.direccion !== undefined)
      cliente.direccion = datos.direccion || null;
    if (datos.modeloCelular !== undefined)
      cliente.modeloCelular = datos.modeloCelular || null;
    return this.clientes.save(cliente);
  }

  async desactivar(codigo: string) {
    const cliente = await this.obtener(codigo);
    if (cliente.fechaBaja) return cliente;
    cliente.activo = false;
    cliente.fechaBaja = new Date();
    return this.clientes.save(cliente);
  }

  async reactivar(codigo: string) {
    const cliente = await this.obtener(codigo);
    cliente.activo = true;
    cliente.fechaBaja = null;
    return this.clientes.save(cliente);
  }
}
