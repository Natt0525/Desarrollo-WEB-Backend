import { Controller, Get } from '@nestjs/common';
import { CatalogoPublicoService } from './catalogo-publico.service.js';

@Controller('catalogo-publico')
export class CatalogoPublicoController {
  constructor(private readonly catalogo: CatalogoPublicoService) {}

  @Get('celulares')
  listarCelulares() {
    return this.catalogo.listarCelulares();
  }

  @Get('pantallas')
  listarPantallas() {
    return this.catalogo.listarPantallas();
  }
}
