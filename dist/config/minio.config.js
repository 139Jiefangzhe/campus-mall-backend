"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.createMinioClient = createMinioClient;
exports.getMinioClient = getMinioClient;
exports.ensureBucketExists = ensureBucketExists;
exports.uploadFile = uploadFile;
exports.downloadFile = downloadFile;
exports.getPresignedUrl = getPresignedUrl;
exports.deleteFile = deleteFile;
exports.deleteFiles = deleteFiles;
exports.generateObjectKey = generateObjectKey;
exports.testMinioConnection = testMinioConnection;
exports.getMinioConnectionInfo = getMinioConnectionInfo;
const Minio = __importStar(require("minio"));
const core_1 = require("@vendure/core");
const constants_1 = require("../common/constants");
function getMinioEnvConfig() {
    return {
        endPoint: process.env.MINIO_ENDPOINT || 'localhost',
        port: parseInt(process.env.MINIO_PORT || '9000', 10),
        useSSL: process.env.MINIO_USE_SSL === 'true',
        accessKey: process.env.MINIO_ACCESS_KEY || 'minioadmin',
        secretKey: process.env.MINIO_SECRET_KEY || 'minioadmin',
        bucket: process.env.MINIO_BUCKET || constants_1.DEFAULT_MINIO_BUCKET,
        region: process.env.MINIO_REGION || 'us-east-1',
    };
}
function createMinioClient() {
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
let minioClientInstance = null;
function getMinioClient() {
    if (!minioClientInstance) {
        minioClientInstance = createMinioClient();
    }
    return minioClientInstance;
}
async function ensureBucketExists(bucket) {
    const client = getMinioClient();
    const env = getMinioEnvConfig();
    const bucketName = bucket || env.bucket;
    try {
        const exists = await client.bucketExists(bucketName);
        if (!exists) {
            await client.makeBucket(bucketName, env.region);
            core_1.Logger.info(`MinIO存储桶 '${bucketName}' 创建成功`);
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
            core_1.Logger.info(`MinIO存储桶 '${bucketName}' 公开读取策略设置成功`);
        }
    }
    catch (error) {
        core_1.Logger.error(`MinIO存储桶操作失败: ${error.message}`, error.stack);
        throw error;
    }
}
async function uploadFile(buffer, key, mimetype, metaData, bucket) {
    const client = getMinioClient();
    const env = getMinioEnvConfig();
    const bucketName = bucket || env.bucket;
    try {
        await ensureBucketExists(bucketName);
        if (buffer.length > constants_1.MAX_UPLOAD_FILE_SIZE) {
            throw new Error(`文件大小超过限制，最大允许${constants_1.MAX_UPLOAD_FILE_SIZE / 1024 / 1024}MB`);
        }
        if (constants_1.ALLOWED_IMAGE_TYPES.includes(mimetype)) {
            core_1.Logger.debug(`上传图片文件: ${key}, 类型: ${mimetype}`);
        }
        const minioMetaData = {
            'Content-Type': mimetype,
            ...metaData,
        };
        await client.putObject(bucketName, key, buffer, buffer.length, minioMetaData);
        const protocol = env.useSSL ? 'https' : 'http';
        const url = `${protocol}://${env.endPoint}:${env.port}/${bucketName}/${key}`;
        const presignedUrl = await client.presignedGetObject(bucketName, key, constants_1.PRESIGNED_URL_EXPIRY);
        core_1.Logger.info(`文件上传成功: ${key}, 大小: ${buffer.length} bytes`);
        return {
            identifier: `${bucketName}/${key}`,
            url,
            presignedUrl,
            size: buffer.length,
            mimetype,
            originalName: key.split('/').pop() || key,
        };
    }
    catch (error) {
        core_1.Logger.error(`文件上传失败: ${error.message}`, error.stack);
        throw error;
    }
}
async function downloadFile(key, bucket) {
    const client = getMinioClient();
    const env = getMinioEnvConfig();
    const bucketName = bucket || env.bucket;
    return new Promise((resolve, reject) => {
        const chunks = [];
        client.getObject(bucketName, key, (err, dataStream) => {
            if (err) {
                core_1.Logger.error(`文件下载失败: ${key}, ${err.message}`, err.stack);
                reject(err);
                return;
            }
            dataStream.on('data', (chunk) => {
                chunks.push(chunk);
            });
            dataStream.on('end', () => {
                const buffer = Buffer.concat(chunks);
                core_1.Logger.debug(`文件下载成功: ${key}, 大小: ${buffer.length} bytes`);
                resolve(buffer);
            });
            dataStream.on('error', (streamErr) => {
                core_1.Logger.error(`文件流读取失败: ${streamErr.message}`);
                reject(streamErr);
            });
        });
    });
}
async function getPresignedUrl(key, expiry = constants_1.PRESIGNED_URL_EXPIRY, bucket) {
    const client = getMinioClient();
    const env = getMinioEnvConfig();
    const bucketName = bucket || env.bucket;
    try {
        const url = await client.presignedGetObject(bucketName, key, expiry);
        return url;
    }
    catch (error) {
        core_1.Logger.error(`生成预签名URL失败: ${error.message}`, error.stack);
        throw error;
    }
}
async function deleteFile(key, bucket) {
    const client = getMinioClient();
    const env = getMinioEnvConfig();
    const bucketName = bucket || env.bucket;
    try {
        await client.removeObject(bucketName, key);
        core_1.Logger.info(`文件删除成功: ${key}`);
    }
    catch (error) {
        core_1.Logger.error(`文件删除失败: ${error.message}`, error.stack);
        throw error;
    }
}
async function deleteFiles(keys, bucket) {
    const client = getMinioClient();
    const env = getMinioEnvConfig();
    const bucketName = bucket || env.bucket;
    try {
        await client.removeObjects(bucketName, keys);
        core_1.Logger.info(`批量删除文件成功: ${keys.length} 个文件`);
    }
    catch (error) {
        core_1.Logger.error(`批量删除文件失败: ${error.message}`, error.stack);
        throw error;
    }
}
function generateObjectKey(category, filename, entityId) {
    const timestamp = Date.now();
    const sanitizedFilename = filename
        .replace(/[^a-zA-Z0-9.\-_]/g, '_')
        .toLowerCase();
    const idPart = entityId ? `${entityId}/` : '';
    return `${category}/${idPart}${timestamp}_${sanitizedFilename}`;
}
async function testMinioConnection() {
    const startTime = Date.now();
    try {
        const client = getMinioClient();
        await client.listBuckets();
        return {
            connected: true,
            responseTime: Date.now() - startTime,
        };
    }
    catch (error) {
        core_1.Logger.error(`MinIO连接测试失败: ${error.message}`);
        return {
            connected: false,
            responseTime: Date.now() - startTime,
        };
    }
}
function getMinioConnectionInfo() {
    const env = getMinioEnvConfig();
    const protocol = env.useSSL ? 'https' : 'http';
    return `${protocol}://${env.endPoint}:${env.port} (bucket: ${env.bucket})`;
}
//# sourceMappingURL=minio.config.js.map