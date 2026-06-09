import Fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import redis from '@fastify/redis';
import rawBody from '@fastify/raw-body';
import dotenv from 'dotenv';
import authRoutes from './routes/auth';
import detectRoutes from './routes/detect';
import subscribeRoutes from './routes/subscribe';
import userRoutes from './routes/user';
import adminRoutes from './routes/admin';

dotenv.config();

const fastify = Fastify({
  logger: true,
});

const start = async () => {
  try {
    // Basic Security & CORS
    await fastify.register(helmet);
    await fastify.register(cors, {
      origin: process.env.ALLOWED_ORIGINS?.split(',') || '*',
    });

    // Redis connection for Rate Limiting
    if (process.env.REDIS_URL) {
      await fastify.register(redis, { url: process.env.REDIS_URL });
      
      await fastify.register(rateLimit, {
        max: 100,
        timeWindow: '1 minute',
        redis: fastify.redis,
      });
    } else {
      await fastify.register(rateLimit, {
        max: 100,
        timeWindow: '1 minute',
      });
    }

    // Health Check
    fastify.get('/health', async () => {
      return { status: 'ok' };
    });

    // API Routes
    await fastify.register(authRoutes, { prefix: '/api/v1/auth' });
    await fastify.register(detectRoutes, { prefix: '/api/v1/detect' });
    await fastify.register(subscribeRoutes, { prefix: '/api/v1/subscribe' });
    await fastify.register(userRoutes, { prefix: '/api/v1/user' });
    await fastify.register(adminRoutes, { prefix: '/api/v1/admin' });

    const port = parseInt(process.env.PORT || '3001');
    await fastify.listen({ port, host: '0.0.0.0' });
    
    console.log(`VeriText Fastify Backend listening on port ${port}`);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();
