import { ConnectionOptions } from 'typeorm';
export declare function getDatabaseConfig(): ConnectionOptions;
export declare function getDatabaseUrl(): string;
export declare function testDatabaseConnection(): Promise<{
    connected: boolean;
    responseTime: number;
}>;
