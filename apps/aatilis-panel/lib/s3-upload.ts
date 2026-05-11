import { uid } from './helpers';
import { getS3ClientInstance } from './s3-client';

function getConfig() {
  return {
    bucket: process.env.STORAGE_BUCKET || 'aatilis',
    cdnUrl: process.env.STORAGE_CDN_URL?.replace(/\/$/, ''),
    endpoint: process.env.STORAGE_ENDPOINT || 'localhost',
    port: process.env.STORAGE_PORT || '9000',
    useSSL: process.env.STORAGE_USE_SSL === 'true',
  };
}

function getFileUrl(key: string): string {
  const config = getConfig();
  if (config.cdnUrl) {
    return `${config.cdnUrl}/${key}`;
  }
  const protocol = config.useSSL ? 'https' : 'http';
  return `${protocol}://${config.endpoint}:${config.port}/${config.bucket}/${key}`;
}

export async function uploadToS3(file: File, directory: string): Promise<string> {
  try {
    const config = getConfig();
    if (!file) throw new Error('No file provided');
    if (!directory) throw new Error('No directory specified');

    const filename = `${uid()}_${file.name}`;
    const key = `${directory}/${filename}`;
    const buffer = Buffer.from(await file.arrayBuffer());

    const minioClient = getS3ClientInstance();
    await minioClient.putObject(config.bucket, key, buffer, buffer.length, {
      'Content-Type': file.type,
      'Cache-Control': 'public, max-age=31536000',
    });

    return getFileUrl(key);
  } catch (error) {
    console.error('Upload failed:', error instanceof Error ? error.message : 'Unknown error');
    throw new Error('Failed to upload file');
  }
}

export async function deleteFromS3(fileUrl: string): Promise<void> {
  try {
    const config = getConfig();
    if (!fileUrl) throw new Error('No file URL provided');

    let key = fileUrl;
    if (config.cdnUrl && fileUrl.startsWith(config.cdnUrl)) {
      key = fileUrl.replace(`${config.cdnUrl}/`, '');
    } else {
      const marker = `/${config.bucket}/`;
      const idx = fileUrl.indexOf(marker);
      if (idx !== -1) {
        key = fileUrl.slice(idx + marker.length);
      }
    }

    await getS3ClientInstance().removeObject(config.bucket, key);
  } catch (error) {
    console.error('Delete failed:', error instanceof Error ? error.message : 'Unknown error');
    throw new Error('Failed to delete file');
  }
}
