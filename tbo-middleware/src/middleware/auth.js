import { logger } from '../logging/logger.js';

export const requireApiKey = (req, res, next) => {
    const apiKey = req.header('X-API-KEY');

    // Keep this in sync with app server fallback unless overridden by env.
    const validApiKey = process.env.GATEWAY_API_KEY || 'ideatourmaker2024';

    if (!apiKey || apiKey !== validApiKey) {
        logger.warn('Unauthorized request blocked', {
            ip: req.ip,
            keyProvided: apiKey ? '*hidden*' : 'none'
        });
        return res.status(401).json({ error: 'Unauthorized: Invalid or missing X-API-KEY' });
    }

    next();
};
