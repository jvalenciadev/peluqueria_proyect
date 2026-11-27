import { Injectable, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, randomUUID } from 'crypto';
import { IsString, IsIn, IsNotEmpty } from 'class-validator';

export class SolicitarUrlSubidaDto {
  @IsString()
  @IsNotEmpty()
  nombre_archivo: string;

  @IsString()
  @IsIn(['image/jpeg', 'image/png', 'image/webp', 'video/mp4'])
  content_type: string;
}

@Injectable()
export class StorageService {
  constructor(private readonly config: ConfigService) {}

  generarPresignedUrl(negocioId: string, dto: SolicitarUrlSubidaDto) {
    const ext = dto.nombre_archivo.split('.').pop()?.toLowerCase() ?? 'bin';
    if (!['jpg', 'jpeg', 'png', 'webp', 'mp4'].includes(ext)) {
      throw new BadRequestException('Extensión de archivo no permitida');
    }

    const bucketBaseUrl =
      this.config.get<string>('STORAGE_PUBLIC_URL') ??
      'https://storage.local.aaproyect.pe';
    const key = `negocios/${negocioId}/social/${randomUUID()}.${ext}`;
    const expiraEn = Math.floor(Date.now() / 1000) + 900; // 15 min
    const secret = this.config.get<string>('JWT_SECRET') ?? 'dev-storage-secret';
    const firma = createHmac('sha256', secret)
      .update(`${key}:${dto.content_type}:${expiraEn}`)
      .digest('hex');

    return {
      key,
      upload_url: `${bucketBaseUrl}/upload/${key}?exp=${expiraEn}&sig=${firma}`,
      public_url: `${bucketBaseUrl}/${key}`,
      content_type: dto.content_type,
      expira_en_segundos: 900,
    };
  }
}
