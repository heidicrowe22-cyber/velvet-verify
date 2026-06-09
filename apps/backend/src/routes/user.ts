import { FastifyInstance, FastifyPluginOptions } from 'fastify';
import { prisma } from '@veritext/db';
import { authenticate } from '../middleware/auth';

export default async function userRoutes(fastify: FastifyInstance, _options: FastifyPluginOptions) {
  fastify.addHook('preHandler', authenticate);

  // Get current user profile
  fastify.get('/me', async (request, reply) => {
    const user = await prisma.user.findUnique({
      where: { id: (request as any).user.id },
      include: { subscription: true },
    });

    if (!user) {
      return reply.status(404).send({ error: 'User not found' });
    }

    return reply.send(user);
  });

  // Get user scan history
  fastify.get('/scans', async (request, reply) => {
    const { limit = '10', offset = '0' } = request.query as any;
    
    const scans = await prisma.scan.findMany({
      where: { userId: (request as any).user.id },
      orderBy: { createdAt: 'desc' },
      take: parseInt(limit),
      skip: parseInt(offset),
    });

    return reply.send(scans);
  });

  // Get user usage stats
  fastify.get('/usage', async (request, reply) => {
    const subscription = await prisma.subscription.findUnique({
      where: { userId: (request as any).user.id },
    });

    const scanCount = await prisma.scan.count({
      where: { userId: (request as any).user.id },
    });

    return reply.send({
      scans_used: scanCount,
      scans_limit: subscription?.plan === 'INDIVIDUAL' ? 100 : 0,
      plan: subscription?.plan || 'FREE',
    });
  });
}
