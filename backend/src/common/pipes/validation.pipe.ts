import { ValidationPipe as NestValidationPipe } from '@nestjs/common';

/**
 * ValidationPipe global — strict mode:
 * - whitelist: descarta propiedades no declaradas en el DTO
 * - forbidNonWhitelisted: lanza 400 si llegan propiedades extra
 * - transform: convierte payload a instancias del DTO con tipos correctos
 */
export class AppValidationPipe extends NestValidationPipe {
  constructor() {
    super({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
      stopAtFirstError: false,
    });
  }
}
