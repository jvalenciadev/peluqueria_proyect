export interface PresignedUploadResult {
  uploadUrl: string;
  publicUrl: string;
  key?: string;
}

export interface StoragePort {
  uploadFile(file: File): Promise<string>;
}
