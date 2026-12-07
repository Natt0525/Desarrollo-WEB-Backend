import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Tecnico } from './tecnico.entity.js';
import { TecnicosController } from './tecnicos.controller.js';
import { TecnicosService } from './tecnicos.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Tecnico])],
  controllers: [TecnicosController],
  providers: [TecnicosService],
  exports: [TecnicosService],
})
export class TecnicosModule {}
