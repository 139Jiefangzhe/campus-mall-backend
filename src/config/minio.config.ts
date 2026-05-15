/**
 * ============================================================================
 * 模块名: MinIO配置
 * 作者: Campus Mall Team
 * 创建日期: 2024-01-15
 * 描述: MinIO对象存储客户端配置，提供文件上传、下载、删除和预签名URL生成功能
 * ============================================================================
 */

import * as Minio from 'minio';
import { Logger } from '@vendure/core';
import { FileUploadResult } from '@common/types';
import {
  DEFAULT_MINIO_BUCKET,
  PRESIGNED_URL_EXPIRY,
  ALLOWED_IMAGE_TYPES,
  MAX_UPLOAD_FILE_SIZE,
} from '@common/constants';

/**
 * MinIO环境变量配置接口
 */
interface MinioEnvConfig {
  /** MinIO服务端点 */
  endPoint: string;
  /** MinIO服务端口 */
  port: number;
  /** 是否使用SSL */
  useSSL: boolean;
  /** 访问密钥 */
  accessKey: string;
  /** 秘密密钥 */
  secretKey: string;
  /** 默认存储桶 */
  bucket: string;
  /** 区域（可选） */
  region: string;
}

/**
 * 从环境变量读取MinIO配置
 * @returns MinIO环境变量配置
 */
function getMinioEnvConfig(): MinioEnvConfig {
  return {
    endPoint: process.env.MINIO_ENDPOINT || 'localhost',
    port: parseInt(process.env.MINIO_PORT || '9000', 10),
    useSSL: process.env.MINIO_USE_SSL === 'true',
    accessKey: process.env.MINIO_ACCESS_KEY || 'minioadmin',
    secretKey: process.env.MINIO_SECRET_KEY || 'minioadmin',
    bucket: process.env.MINIO_BUCKET || DEFAULT_MINIO_BUCKET,
    region: process.env.MINIO_REGION || 'us-east-1',
  };
}

/**
 * 创建MinIO客户端实例
 * @returns MinIO客户端
 */
export function createMinioClient(): Minio.Client {
  const env = getMinioEnvConfig();
  return new Minio.Client({
    endPoint: env.endPoint,
    port: env.port,
    useSSL: env.useSSL,
    accessKey: env.accessKey,
    secretKey: env.secretKey,
    region: env.region,
  });
}

/** MinIO客户端单例 */
let minioClientInstance: Minio.Client | null = null;

/**
 * 获取MinIO客户端单例
 * @returns MinIO客户端实例
 */
export function getMinioClient(): Minio.Client {
  if (!minioClientInstance) {
    minioClientInstance = createMinioClient();
  }
  return minioClientInstance;
}

/**
 * 确保存储桶存在（不存在则自动创建）
 * @param bucket - 存储桶名称
 */
export async function ensureBucketExists(bucket?: string): Promise<void> {
  const client = getMinioClient();
  const env = getMinioEnvConfig();
  const bucketName = bucket || env.bucket;

  try {
    const exists = await client.bucketExists(bucketName);
    if (!exists) {
      // 创建存储桶
      await client.makeBucket(bucketName, env.region);
      Logger.info(`MinIO存储桶 '${bucketName}' 创建成功`);

      // 设置存储桶公开读取策略（用于公开访问的图片资源）
      const policy = {
        Version: '2012-10-17',
        Statement: [
          {
            Effect: 'Allow',
            Principal: { AWS: ['*'] },
            Action: ['s3:GetObject'],
            Resource: [`arn:aws:s3:::${bucketName}/*`],
          },
        ],
      };
      await client.setBucketPolicy(bucketName, JSON.stringify(policy));
      Logger.info(`MinIO存储桶 '${bucketName}' 公开读取策略设置成功`);
    }
  } catch (error) {
    Logger.error(
      `MinIO存储桶操作失败: ${(error as Error).message}`,
      (error as Error).stack,
    );
    throw error;
  }
}

/**
 * 上传文件到MinIO
 * @param buffer - 文件二进制数据
 * @param key - 文件存储路径/名称
 * @param mimetype - 文件MIME类型
 * @param metaData - 文件元数据
 * @param bucket - 存储桶名称（默认使用配置的bucket）
 * @returns 上传结果
 */
export async function uploadFile(
  buffer: Buffer,
  key: string,
  mimetype: string,
  metaData?: Record<string, string | number>,
  bucket?: string,
): Promise<FileUploadResult> {
  const client = getMinioClient();
  const env = getMinioEnvConfig();
  const bucketName = bucket || env.bucket;

  try {
    // 确保存储桶存在
    await ensureBucketExists(bucketName);

    // 验证文件大小
    if (buffer.length > MAX_UPLOAD_FILE_SIZE) {
      throw new Error(
        `文件大小超过限制，最大允许${MAX_UPLOAD_FILE_SIZE / 1024 / 1024}MB`,
      );
    }

    // 验证图片类型
    if (ALLOWED_IMAGE_TYPES.includes(mimetype)) {
      // 可以在此添加图片尺寸检查
      Logger.debug(`上传图片文件: ${key}, 类型: ${mimetype}`);
    }

    // 构建MinIO元数据
    const minioMetaData: Minio.ItemBucketMetadata = {
      'Content-Type': mimetype,
      ...metaData,
    };

    // 上传文件
    await client.putObject(bucketName, key, buffer, buffer.length, minioMetaData);

    // 构建访问URL
    const protocol = env.useSSL ? 'https' : 'http';
    const url = `${protocol}://${env.endPoint}:${env.port}/${bucketName}/${key}`;

    // 生成预签名URL
    const presignedUrl = await client.presignedGetObject(
      bucketName,
      key,
      PRESIGNED_URL_EXPIRY,
    );

    Logger.info(`文件上传成功: ${key}, 大小: ${buffer.length} bytes`);

    return {
      identifier: `${bucketName}/${key}`,
      url,
      presignedUrl,
      size: buffer.length,
      mimetype,
      originalName: key.split('/').pop() || key,
    };
  } catch (error) {
    Logger.error(`文件上传失败: ${(error as Error).message}`, (error as Error).stack);
    throw error;
  }
}

/**
 * 从MinIO下载文件
 * @param key - 文件存储路径/名称
 * @param bucket - 存储桶名称
 * @returns 文件二进制数据
 */
export async function downloadFile(
  key: string,
  bucket?: string,
): Promise<Buffer> {
  const client = getMinioClient();
  const env = getMinioEnvConfig();
  const bucketName = bucket || env.bucket;

  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    client.getObject(bucketName, key, (err, dataStream) => {
      if (err) {
        Logger.error(`文件下载失败: ${key}, ${err.message}`, err.stack);
        reject(err);
        return;
      }

      dataStream.on('data', (chunk: Buffer) => {
        chunks.push(chunk);
      });

      dataStream.on('end', () => {
        const buffer = Buffer.concat(chunks);
        Logger.debug(`文件下载成功: ${key}, 大小: ${buffer.length} bytes`);
        resolve(buffer);
      });

      dataStream.on('error', (streamErr: Error) => {
        Logger.error(`文件流读取失败: ${streamErr.message}`);
        reject(streamErr);
      });
    });
  });
}

/**
 * 获取文件的预签名URL
 * @param key - 文件存储路径/名称
 * @param expiry - 过期时间（秒），默认1小时
 * @param bucket - 存储桶名称
 * @returns 预签名URL
 */
export async function getPresignedUrl(
  key: string,
  expiry: number = PRESIGNED_URL_EXPIRY,
  bucket?: string,
): Promise<string> {
  const client = getMinioClient();
  const env = getMinioEnvConfig();
  const bucketName = bucket || env.bucket;

  try {
    const url = await client.presignedGetObject(bucketName, key, expiry);
    return url;
  } catch (error) {
    Logger.error(
      `生成预签名URL失败: ${(error as Error).message}`,
      (error as Error).stack,
    );
    throw error;
  }
}

/**
 * 删除MinIO上的文件
 * @param key - 文件存储路径/名称
 * @param bucket - 存储桶名称
 */
export async function deleteFile(key: string, bucket?: string): Promise<void> {
  const client = getMinioClient();
  const env = getMinioEnvConfig();
  const bucketName = bucket || env.bucket;

  try {
    await client.removeObject(bucketName, key);
    Logger.info(`文件删除成功: ${key}`);
  } catch (error) {
    Logger.error(`文件删除失败: ${(error as Error).message}`, (error as Error).stack);
    throw error;
  }
}

/**
 * 批量删除文件
 * @param keys - 文件路径列表
 * @param bucket - 存储桶名称
 */
export async function deleteFiles(keys: string[], bucket?: string): Promise<void> {
  const client = getMinioClient();
  const env = getMinioEnvConfig();
  const bucketName = bucket || env.bucket;

  try {
    await client.removeObjects(bucketName, keys);
    Logger.info(`批量删除文件成功: ${keys.length} 个文件`);
  } catch (error) {
    Logger.error(`批量删除文件失败: ${(error as Error).message}`, (error as Error).stack);
    throw error;
  }
}

/**
 * 生成对象存储中的文件键名
 * @param category - 文件分类目录（如 products, avatars, proofs）
 * @param filename - 原始文件名
 * @param entityId - 关联实体ID（可选）
 * @returns 规范化后的文件键名
 */
export function generateObjectKey(
  category: string,
  filename: string,
  entityId?: string,
): string {
  const timestamp = Date.now();
  const sanitizedFilename = filename
    .replace(/[^a-zA-Z0-9.\-_]/g, '_')
    .toLowerCase();
  const idPart = entityId ? `${entityId}/` : '';
  return `${category}/${idPart}${timestamp}_${sanitizedFilename}`;
}

/**
 * 测试MinIO连接（用于健康检查）
 * @returns 连接是否成功
 */
export async function testMinioConnection(): Promise<{
  connected: boolean;
  responseTime: number;
}> {
  const startTime = Date.now();
  try {
    const client = getMinioClient();
    // 通过列出存储桶测试连接
    await client.listBuckets();
    return {
      connected: true,
      responseTime: Date.now() - startTime,
    };
  } catch (error) {
    Logger.error(`MinIO连接测试失败: ${(error as Error).message}`);
    return {
      connected: false,
      responseTime: Date.now() - startTime,
    };
  }
}

/**
 * 获取MinIO连接信息（用于日志）
 * @returns 脱敏后的连接信息
 */
export function getMinioConnectionInfo(): string {
  const env = getMinioEnvConfig();
  const protocol = env.useSSL ? 'https' : 'http';
  return `${protocol}://${env.endPoint}:${env.port} (bucket: ${env.bucket})`;
}
