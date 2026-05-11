import { Client } from 'minio';

function getMinioClient(): Client {
  const endPoint = process.env.STORAGE_ENDPOINT || 'localhost';
  const port = parseInt(process.env.STORAGE_PORT || '9000', 10);
  const useSSL = process.env.STORAGE_USE_SSL === 'true';

  return new Client({
    endPoint,
    port,
    useSSL,
    accessKey: process.env.STORAGE_ACCESS_KEY_ID || '',
    secretKey: process.env.STORAGE_SECRET_ACCESS_KEY || '',
  });
}

let minioClientInstance: Client | null = null;

export function getS3ClientInstance(): Client {
  if (!minioClientInstance) {
    minioClientInstance = getMinioClient();
  }
  return minioClientInstance;
}
