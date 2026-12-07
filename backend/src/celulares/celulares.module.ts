import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Celular } from './celular.entity.js';
import { CelularesController } from './celulares.controller.js';
import { CelularesService } from './celulares.service.js';
import { RevisionCelular } from './revision-celular.entity.js';
import { FotoCelular } from './foto-celular.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([Celular, RevisionCelular, FotoCelular])],
  controllers: [CelularesController],
  providers: [CelularesService],
})
export class CelularesModule {}
