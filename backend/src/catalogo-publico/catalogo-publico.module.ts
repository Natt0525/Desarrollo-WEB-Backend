import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Celular } from '../celulares/celular.entity.js';
import { FotoCelular } from '../celulares/foto-celular.entity.js';
import { RevisionCelular } from '../celulares/revision-celular.entity.js';
import { CompatibilidadPantalla } from '../pantallas/compatibilidad-pantalla.entity.js';
import { FotoPantalla } from '../pantallas/foto-pantalla.entity.js';
import { Pantalla } from '../pantallas/pantalla.entity.js';
import { CatalogoPublicoController } from './catalogo-publico.controller.js';
import { CatalogoPublicoService } from './catalogo-publico.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Celular, RevisionCelular, FotoCelular, Pantalla, CompatibilidadPantalla, FotoPantalla])],
  controllers: [CatalogoPublicoController],
  providers: [CatalogoPublicoService],
})
export class CatalogoPublicoModule {}
