import { logger } from '../logging/logger.js';

export const errorHandler = (err, req, res, next) => {
    logger.error('Unhandled Gateway Error', {
        error: err.message,
        stack: err.stack,
        url: req.originalUrl
    });

    const status = err.status || 500;
    res.status(status).json({
        error: 'OTA Gateway Error',
        message: err.message || 'Internal Server Error'
    });
};
