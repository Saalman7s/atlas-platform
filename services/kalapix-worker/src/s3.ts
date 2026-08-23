import { S3Service } from '@atlas/s3';
import { loadEnvironmentVariables } from './env';

loadEnvironmentVariables();

export const KALAPIX_IMAGES_BUCKET = 'kalapix-images';

export const s3 = new S3Service({
  endPoint: process.env['MINIO_ENDPOINT'] || 'localhost',
  port: parseInt(process.env['MINIO_PORT'] || '9000', 10),
  useSSL: process.env['MINIO_USE_SSL'] === 'true',
  accessKey: process.env['MINIO_ACCESS_KEY'] || 'minioadmin',
  secretKey: process.env['MINIO_SECRET_KEY'] || 'minioadmin',
});

export async function downloadImageBuffer(storageKey: string): Promise<Buffer> {
  const stream = await s3.download(KALAPIX_IMAGES_BUCKET, storageKey);
  const chunks: Buffer[] = [];
  for await (const chunk of stream) {
    chunks.push(chunk as Buffer);
  }
  return Buffer.concat(chunks);
}
