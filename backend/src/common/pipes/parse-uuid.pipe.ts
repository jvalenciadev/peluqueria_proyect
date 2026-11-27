import {
  ArgumentMetadata,
  BadRequestException,
  Injectable,
  PipeTransform,
} from '@nestjs/common';
import { validate as uuidValidate, version as uuidVersion } from 'uuid';

@Injectable()
export class ParseUuidPipe implements PipeTransform<string, string> {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  transform(value: string, _metadata: ArgumentMetadata): string {
    if (!value || !uuidValidate(value) || uuidVersion(value) !== 4) {
      throw new BadRequestException(
        `El valor '${value}' no es un UUID v4 válido`,
      );
    }
    return value;
  }
}
