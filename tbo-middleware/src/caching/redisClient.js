import { createClient } from 'redis';
import { logger } from '../logging/logger.js';
import crypto from 'crypto';

let client;
const CACHE_TTL = 300; // 5 minutes

export const initRedis = async () => {
    try {
        client = createClient({
            url: process.env.REDIS_URL || 'redis://redis:6379'
        });

        client.on('error', (err) => logger.error('Redis Client Error', err));
        client.on('connect', () => logger.info('Connected to Redis successfully.'));

        await client.connect();
    } catch (err) {
        logger.error('Failed to initialize Redis', err);
    }
};

export const generateCacheKey = (prefix, payload) => {
    const hash = crypto.createHash('sha256').update(JSON.stringify(payload)).digest('hex');
    return `${prefix}:${hash}`;
};

export const cacheMiddleware = (prefix) => {
    return async (req, res, next) => {
        if (!client || !client.isReady) {
            return next();
        }

        try {
            const key = generateCacheKey(prefix, req.body);
            const cachedData = await client.get(key);

            if (cachedData) {
                logger.info(`Cache HIT for key: ${key}`);
                res.setHeader('X-Cache', 'HIT');
                return res.json(JSON.parse(cachedData));
            }

            // Cache MISS - intercept res.json to cache the response before sending
            res.setHeader('X-Cache', 'MISS');
            const originalJson = res.json;
            res.json = function (data) {
                // Only cache successful status codes
                if (res.statusCode >= 200 && res.statusCode < 300) {
                    client.setEx(key, CACHE_TTL, JSON.stringify(data)).catch(err => {
                        logger.error('Error setting cache', err);
                    });
                }
                originalJson.call(this, data);
            };

            next();
        } catch (err) {
            logger.error('Cache middleware error', err);
            next();
        }
    };
};
