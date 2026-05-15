import { VendureConfig, RuntimeVendureConfig } from '@vendure/core';
export declare const vendureConfig: VendureConfig;
export declare function getRuntimeVendureConfig(): RuntimeVendureConfig;
export declare function initializeServices(): Promise<void>;
export declare function getConfigSummary(): Record<string, string>;
