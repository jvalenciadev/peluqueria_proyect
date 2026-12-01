import type { StoragePort } from '@/core/ports/storage.port';
import { httpClient } from '../http/axios-client';
import { API_ENDPOINTS } from '../http/endpoints';

interface SubirUrlResponse {
  url_firmada?: string;
  uploadUrl?: string;
  url_publica?: string;
  publicUrl?: string;
  url?: string;
}

export const presignedStorage: StoragePort = {
  async uploadFile(file: File): Promise<string> {
    const signed = await httpClient.post<SubirUrlResponse>(
      API_ENDPOINTS.social.subirUrl,
      {
        nombre_archivo: file.name,
        content_type: file.type || 'image/jpeg',
      },
    );

    const uploadUrl = signed.url_firmada ?? signed.uploadUrl;
    if (!uploadUrl) {
      throw new Error('El servidor no devolvió una URL firmada para subir el archivo.');
    }

    const uploadResponse = await fetch(uploadUrl, {
      method: 'PUT',
      headers: {
        'Content-Type': file.type || 'application/octet-stream',
      },
      body: file,
    });

    if (!uploadResponse.ok) {
      throw new Error(`Error al subir el archivo (${uploadResponse.status})`);
    }

    return (
      signed.url_publica ??
      signed.publicUrl ??
      signed.url ??
      uploadUrl.split('?')[0] ??
      uploadUrl
    );
  },
};
