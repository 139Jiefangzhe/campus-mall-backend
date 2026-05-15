import { RedisOptions } from 'ioredis';
export declare function getRedisOptions(): RedisOptions;
export declare function getRedisCacheConfig(): {
    namespace: string;
    redisOptions: {
        host: string;
        port: number;
        password: string | undefined;
        db: number;
        connectTimeout: number;
        maxRetriesPerRequest: number;
    };
};
export declare function getRedisSessionConfig(): {
    store: "redis";
    redisOptions: {
        host: string;
        port: number;
        password: string | undefined;
        db: number;
        keyPrefix: string;
    };
    ttl: number;
};
export declare function getRedisJobQueueConfig(): {
    store: "redis";
    redisOptions: {
        host: string;
        port: number;
        password: string | undefined;
        db: number;
        keyPrefix: string;
        connectTimeout: number;
        maxRetriesPerRequest: number;
    };
    queuePrefix: string;
};
export declare function getRedisUrl(): string;
export declare function testRedisConnection(): Promise<{
    connected: boolean;
    responseTime: number;
}>;
