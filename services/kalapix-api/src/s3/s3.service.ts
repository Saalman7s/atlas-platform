import { Injectable } from '@nestjs/common';
import { S3Service as CoreS3Service } from '@atlas/s3';
import { loadEnvironmentVariables } from '../env.loader';

export const KALAPIX_IMAGES_BUCKET = 'kalapix-images';

@Injectable()
export class KalapixS3Service {
  private readonly client: CoreS3Service;
  /**
   * Separate client used only for presigned URLs. MINIO_ENDPOINT is the
   * Docker-internal hostname (e.g. "minio") this API container uses to
   * reach MinIO directly — that hostname is not resolvable from the
   * browser. MINIO_PUBLIC_* points at the host the browser can actually
   * reach (e.g. "localhost" in dev, a real domain behind a reverse proxy
   * in prod) and is baked into presigned URLs by the minio-js SDK, so it
   * must come from a client constructed with that endpoint.
   */
  private readonly publicClient: CoreS3Service;

  constructor() {
    loadEnvironmentVariables();

    this.client = new CoreS3Service({
      endPoint: process.env['MINIO_ENDPOINT'] || 'localhost',
      port: parseInt(process.env['MINIO_PORT'] || '9000', 10),
      useSSL: process.env['MINIO_USE_SSL'] === 'true',
      accessKey: process.env['MINIO_ACCESS_KEY'] || 'minioadmin',
      secretKey: process.env['MINIO_SECRET_KEY'] || 'minioadmin',
    });

    this.publicClient = new CoreS3Service({
      endPoint: process.env['MINIO_PUBLIC_ENDPOINT'] || process.env['MINIO_ENDPOINT'] || 'localhost',
      port: parseInt(process.env['MINIO_PUBLIC_PORT'] || process.env['MINIO_PORT'] || '9000', 10),
      useSSL: (process.env['MINIO_PUBLIC_USE_SSL'] ?? process.env['MINIO_USE_SSL']) === 'true',
      accessKey: process.env['MINIO_ACCESS_KEY'] || 'minioadmin',
      secretKey: process.env['MINIO_SECRET_KEY'] || 'minioadmin',
      // Presigning needs the bucket's region; without it, minio-js makes a real
      // network call to the client's own endPoint to look it up — which fails
      // here since MINIO_PUBLIC_ENDPOINT (e.g. "localhost") isn't reachable
      // from inside this container. Hardcoding it (matches ensureBucket's
      // 'us-east-1' in @atlas/s3) skips that lookup entirely.
      region: 'us-east-1',
    });
  }

  /**
   * Presigned GET url for a MinIO object key, or null when the key is
   * missing/unset — callers should render a placeholder in that case
   * rather than requesting a URL that will 404.
   */
  async getPresignedUrl(storageKey: string | null | undefined): Promise<string | null> {
    if (!storageKey || storageKey === 'MISSING') {
      return null;
    }

    return this.publicClient.getPresignedUrl({
      bucket: KALAPIX_IMAGES_BUCKET,
      fileName: storageKey,
      expirySeconds: 3600,
    });
  }

  async uploadBuffer(
    storageKey: string,
    buffer: Buffer,
    contentType?: string,
  ): Promise<void> {
    await this.client.upload({
      bucket: KALAPIX_IMAGES_BUCKET,
      fileName: storageKey,
      file: buffer,
      contentType,
    });
  }

  /** Reads an existing object back into memory — used when an image is copied to a new slot (e.g. the replace "swap" path). */
  async downloadBuffer(storageKey: string): Promise<Buffer | null> {
    if (!storageKey || storageKey === 'MISSING') return null;
    try {
      const stream = await this.client.download(KALAPIX_IMAGES_BUCKET, storageKey);
      const chunks: Buffer[] = [];
      for await (const chunk of stream) {
        chunks.push(chunk as Buffer);
      }
      return Buffer.concat(chunks);
    } catch {
      return null;
    }
  }
}
