import { NestFactory } from '@nestjs/core';
import { randomBytes } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { DataSource } from 'typeorm';
import { AppModule } from '../app.module.js';
import { AutenticacionService } from '../autenticacion/autenticacion.service.js';
import { Cliente } from '../clientes/cliente.entity.js';
import { OrdenReparacion } from '../ganancias/orden-reparacion.entity.js';
import { TrabajoReparacion } from '../ganancias/trabajo-reparacion.entity.js';
import { Tecnico } from '../tecnicos/tecnico.entity.js';

const accion = process.argv[2];
const rutaCredenciales = process.argv[3];
if (!rutaCredenciales || !['crear', 'desactivar'].includes(accion)) {
  throw new Error('Uso: node dist/scripts/usuario-prueba-ordenes.js crear|desactivar <archivo-temporal>');
}

const aplicacion = await NestFactory.createApplicationContext(AppModule, { logger: false });
const autenticacion = aplicacion.get(AutenticacionService);
const dataSource = aplicacion.get(DataSource);

try {
  if (accion === 'crear') {
    const sufijo = Date.now().toString().slice(-8);
    const nombreUsuario = `prueba_ordenes_${sufijo}`;
    const contrasena = `Zt${randomBytes(14).toString('hex')}A1!`;
    const usuario = await autenticacion.crearUsuario({ nombreUsuario, correo: null, contrasena, rol: 'propietario' });
    await writeFile(rutaCredenciales, JSON.stringify({ id: usuario.id, nombreUsuario, contrasena }), { encoding: 'utf8', flag: 'wx' });
    process.stdout.write(JSON.stringify({ creado: true, id: usuario.id, nombreUsuario }));
  } else {
    const credenciales = JSON.parse(await readFile(rutaCredenciales, 'utf8')) as { id: string; nombreUsuario: string };
    const clientes = await dataSource.getRepository(Cliente).createQueryBuilder('cliente')
      .where('cliente.nombre LIKE :marca', { marca: 'Cliente PRUEBA-%' })
      .andWhere('cliente.activo = :activo', { activo: true })
      .getMany();
    const tecnicos = await dataSource.getRepository(Tecnico).createQueryBuilder('tecnico')
      .where('tecnico.nombre LIKE :marca', { marca: 'Tecnico PRUEBA-%' })
      .andWhere('tecnico.activo = :activo', { activo: true })
      .getMany();
    let clientesHuerfanos = 0;
    let tecnicosHuerfanos = 0;

    for (const cliente of clientes) {
      if (await dataSource.getRepository(OrdenReparacion).countBy({ clienteId: cliente.id }) === 0) {
        cliente.activo = false;
        cliente.fechaBaja = new Date();
        await dataSource.getRepository(Cliente).save(cliente);
        clientesHuerfanos += 1;
      }
    }
    for (const tecnico of tecnicos) {
      if (await dataSource.getRepository(TrabajoReparacion).countBy({ tecnicoId: tecnico.id }) === 0) {
        tecnico.activo = false;
        tecnico.fechaBaja = new Date();
        await dataSource.getRepository(Tecnico).save(tecnico);
        tecnicosHuerfanos += 1;
      }
    }
    await autenticacion.cambiarEstadoUsuario(credenciales.id, false, '0');
    process.stdout.write(JSON.stringify({
      desactivado: true,
      id: credenciales.id,
      nombreUsuario: credenciales.nombreUsuario,
      clientesHuerfanos,
      tecnicosHuerfanos,
    }));
  }
} finally {
  await aplicacion.close();
}
