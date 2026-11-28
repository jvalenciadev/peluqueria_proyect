import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Delete,
  Body,
  Param,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { RbacService } from './rbac.service';
import {
  CrearRolDto,
  ActualizarRolDto,
  AsignarPermisosRolDto,
  AsignarMiembroDto,
  ActualizarMiembroDto,
} from './dto/rbac.dto';
import { NegocioId } from '../common/decorators/negocio-id.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { ParseUuidPipe } from '../common/pipes/parse-uuid.pipe';

@Controller('rbac')
@Roles('DUENO', 'ADMIN')
export class RbacController {
  constructor(private readonly rbacService: RbacService) {}

  @Get('permisos')
  async listarPermisos() {
    return this.rbacService.listarPermisos();
  }

  @Get('roles')
  async listarRoles(@NegocioId() negocioId: string) {
    return this.rbacService.listarRoles(negocioId);
  }

  @Post('roles')
  async crearRol(
    @NegocioId() negocioId: string,
    @Body() dto: CrearRolDto,
  ) {
    return this.rbacService.crearRol(negocioId, dto);
  }

  @Put('roles/:id')
  async actualizarRol(
    @NegocioId() negocioId: string,
    @Param('id', ParseUuidPipe) rolId: string,
    @Body() dto: ActualizarRolDto,
  ) {
    return this.rbacService.actualizarRol(negocioId, rolId, dto);
  }

  @Get('roles/:id/permisos')
  async obtenerPermisosRol(
    @NegocioId() negocioId: string,
    @Param('id', ParseUuidPipe) rolId: string,
  ) {
    return this.rbacService.obtenerPermisosRol(negocioId, rolId);
  }

  @Put('roles/:id/permisos')
  async actualizarPermisosRol(
    @NegocioId() negocioId: string,
    @Param('id', ParseUuidPipe) rolId: string,
    @Body() dto: AsignarPermisosRolDto,
  ) {
    return this.rbacService.actualizarPermisosRol(negocioId, rolId, dto);
  }

  @Get('miembros')
  async listarMiembros(@NegocioId() negocioId: string) {
    return this.rbacService.listarMiembros(negocioId);
  }

  @Post('miembros')
  async asignarMiembro(
    @NegocioId() negocioId: string,
    @Body() dto: AsignarMiembroDto,
  ) {
    return this.rbacService.asignarMiembro(negocioId, dto);
  }

  @Patch('miembros/:id')
  async actualizarMiembro(
    @NegocioId() negocioId: string,
    @Param('id', ParseUuidPipe) miembroId: string,
    @Body() dto: ActualizarMiembroDto,
  ) {
    return this.rbacService.actualizarMiembro(negocioId, miembroId, dto);
  }

  @Delete('miembros/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async eliminarMiembro(
    @NegocioId() negocioId: string,
    @Param('id', ParseUuidPipe) miembroId: string,
  ): Promise<void> {
    await this.rbacService.eliminarMiembro(negocioId, miembroId);
  }
}
