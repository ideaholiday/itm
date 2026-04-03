import winston from 'winston';
import fs from 'fs';
import path from 'path';

// Ensure log directory exists
const logDir = '/var/log/tbo-middleware';
if (!fs.existsSync(logDir)) {
    try {
        fs.mkdirSync(logDir, { recursive: true });
    } catch (err) {
        console.warn('Could not create log directory, falling back to local logs folder:', err.message);
    }
}

// Fallback to local logs directory if /var/log is not writable (e.g. local dev)
const actualLogDir = fs.existsSync(logDir) ? logDir : path.join(process.cwd(), 'logs');
if (!fs.existsSync(actualLogDir)) {
    fs.mkdirSync(actualLogDir, { recursive: true });
}

export const logger = winston.createLogger({
    level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
    format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.errors({ stack: true }),
        winston.format.json()
    ),
    defaultMeta: { service: 'ota-api-gateway' },
    transports: [
        new winston.transports.File({ filename: path.join(actualLogDir, 'error.log'), level: 'error' }),
        new winston.transports.File({ filename: path.join(actualLogDir, 'gateway.log') })
    ]
});

// If we're not in production, log to console format as well
if (process.env.NODE_ENV !== 'production') {
    logger.add(new winston.transports.Console({
        format: winston.format.simple(),
    }));
}

export const requestLogger = (req, res, next) => {
    const start = Date.now();
    res.on('finish', () => {
        const duration = Date.now() - start;
        logger.info('API Request', {
            method: req.method,
            url: req.originalUrl,
            status: res.statusCode,
            durationMs: duration,
            ip: req.ip || req.headers['x-forwarded-for'],
            userAgent: req.headers['user-agent']
        });
    });
    next();
};
