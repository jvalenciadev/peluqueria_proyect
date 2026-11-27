import {
  Controller,
  Get,
  Query,
  ParseIntPipe,
  DefaultValuePipe,
} from '@nestjs/common';
import { AuditoriaService } from './auditoria.service';
import { NegocioId } from '../common/decorators/negocio-id.decorator';
import { Roles } from '../common/decorators/roles.decorator';

@Controller('auditoria')
@Roles('DUENO', 'ADMIN')
export class AuditoriaController {
  constructor(private readonly auditoriaService: AuditoriaService) {}

  @Get()
  async listar(
    @NegocioId() negocioId: string,
    @Query('tabla') tabla?: string,
    @Query('pagina', new DefaultValuePipe(1), ParseIntPipe) pagina = 1,
    @Query('limite', new DefaultValuePipe(30), ParseIntPipe) limite = 30,
  ) {
    return this.auditoriaService.listar(
      negocioId,
      tabla,
      pagina,
      Math.min(limite, 50),
    );
  }
}
