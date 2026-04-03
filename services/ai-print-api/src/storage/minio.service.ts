import { Injectable, OnModuleInit } from '@nestjs/common';
import { Client } from 'minio';

@Injectable()
export class MinioService implements OnModuleInit {
  private readonly bucketName = process.env['MINIO_BUCKET'] ?? 'aip-assets';
  private readonly client: Client;

  constructor() {
    this.client = new Client({
      endPoint: process.env['MINIO_ENDPOINT'] ?? 'localhost',
      port: Number(process.env['MINIO_PORT'] ?? 9000),
      useSSL: process.env['MINIO_USE_SSL'] === 'true',
      accessKey: process.env['MINIO_ACCESS_KEY'] ?? 'minioadmin',
      secretKey: process.env['MINIO_SECRET_KEY'] ?? 'minioadmin',
    });
  }

  async onModuleInit(): Promise<void> {
    const exists = await this.client.bucketExists(this.bucketName);
    if (!exists) {
      await this.client.makeBucket(this.bucketName, 'us-east-1');
    }
  }

  async health() {
    const exists = await this.client.bucketExists(this.bucketName);
    return {
      ok: exists,
      bucket: this.bucketName,
    };
  }

  async uploadBuffer(
    key: string,
    payload: Buffer,
    contentType: string,
  ): Promise<{ bucket: string; key: string }> {
    await this.client.putObject(this.bucketName, key, payload, payload.length, {
      'Content-Type': contentType,
    });

    return {
      bucket: this.bucketName,
      key,
    };
  }

  async getPresignedUrl(
    key: string,
    expirySeconds: number,
  ): Promise<string> {
    return this.client.presignedGetObject(this.bucketName, key, expirySeconds);
  }

  async getObjectBuffer(key: string): Promise<Buffer> {
    const stream = await this.client.getObject(this.bucketName, key);
    const chunks: Buffer[] = [];

    await new Promise<void>((resolve, reject) => {
      stream.on('data', (chunk: Buffer) => {
        chunks.push(Buffer.from(chunk));
      });
      stream.on('end', () => resolve());
      stream.on('error', (error) => reject(error));
    });

    return Buffer.concat(chunks);
  }
}
