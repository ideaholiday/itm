import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import helmet from 'helmet';
import { v4 as uuidv4 } from 'uuid';
import path from 'path';
import { fileURLToPath } from 'url';

import { logger, requestLogger } from './logging/logger.js';
import { initRedis } from './caching/redisClient.js';
import { errorHandler } from './middleware/errorHandler.js';
import apiRoutes from './routes/api.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.set('trust proxy', 1);
const PORT = process.env.PORT || 4000;
const START_TIME = Date.now();

// ─── Initialization ──────────────────────────────────────────────────────────
initRedis().catch(err => logger.error('Redis initialization failed', err));

// ─── Middleware Pipeline ───────────────────────────────────────────────────
app.use(helmet()); // Security headers
app.use(cors({
    origin: process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(',') : '*',
}));
app.use(express.json({ limit: '5mb' }));

// Add Request ID for tracing
app.use((req, res, next) => {
    req.id = uuidv4();
    res.setHeader('X-Request-ID', req.id);
    next();
});

// Access logger
app.use(requestLogger);

// ─── Monitoring & Health ───────────────────────────────────────────────────
app.get('/health', (req, res) => {
    res.json({
        status: 'ok',
        service: 'OTA API Gateway',
        version: '1.2.0',
        timestamp: new Date().toISOString()
    });
});

app.get('/uptime', (req, res) => {
    res.json({
        uptimeSeconds: Math.floor((Date.now() - START_TIME) / 1000)
    });
});

app.get('/metrics', (req, res) => {
    // Basic metrics for now payload
    const memUsage = process.memoryUsage();
    res.json({
        memory: {
            rss: `${Math.round(memUsage.rss / 1024 / 1024)} MB`,
            heapTotal: `${Math.round(memUsage.heapTotal / 1024 / 1024)} MB`,
            heapUsed: `${Math.round(memUsage.heapUsed / 1024 / 1024)} MB`
        }
    });
});

// ─── UI / Internal Tester ──────────────────────────────────────────────────
// Serve the static HTML tester page at /tester
app.use('/tester', express.static(path.join(__dirname, 'public')));

// ─── Main API Routes ───────────────────────────────────────────────────────
// Provide backward compatibility for existing endpoints, or use /api/v1 namespacing
app.use('/', apiRoutes);

// ─── Error Handling ────────────────────────────────────────────────────────
app.use(errorHandler);

// ─── Start Server ────────────────────────────────────────────────────────
app.listen(PORT, '0.0.0.0', () => {
    logger.info(`✅ OTA Gateway running on http://0.0.0.0:${PORT}`);
    logger.info(`   Process ID: ${process.pid}`);
});
