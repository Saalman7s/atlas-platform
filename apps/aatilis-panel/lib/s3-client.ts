import { Client } from 'minio';

function getMinioClient(): Client {
  const endPoint = process.env.MINIO_ENDPOINT || 'localhost';
  const port = parseInt(process.env.MINIO_PORT || '9000', 10);
  const useSSL = process.env.MINIO_USE_SSL === 'true';

  return new Client({
    endPoint,
    port,
    useSSL,
    accessKey: process.env.MINIO_ACCESS_KEY || '',
    secretKey: process.env.MINIO_SECRET_KEY || '',
  });
}

let minioClientInstance: Client | null = null;

export function getS3ClientInstance(): Client {
  if (!minioClientInstance) {
    minioClientInstance = getMinioClient();
  }
  return minioClientInstance;
}
