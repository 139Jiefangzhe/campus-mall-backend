import * as Minio from 'minio';
import { FileUploadResult } from '../common/types';
export declare function createMinioClient(): Minio.Client;
export declare function getMinioClient(): Minio.Client;
export declare function ensureBucketExists(bucket?: string): Promise<void>;
export declare function uploadFile(buffer: Buffer, key: string, mimetype: string, metaData?: Record<string, string | number>, bucket?: string): Promise<FileUploadResult>;
export declare function downloadFile(key: string, bucket?: string): Promise<Buffer>;
export declare function getPresignedUrl(key: string, expiry?: number, bucket?: string): Promise<string>;
export declare function deleteFile(key: string, bucket?: string): Promise<void>;
export declare function deleteFiles(keys: string[], bucket?: string): Promise<void>;
export declare function generateObjectKey(category: string, filename: string, entityId?: string): string;
export declare function testMinioConnection(): Promise<{
    connected: boolean;
    responseTime: number;
}>;
export declare function getMinioConnectionInfo(): string;
