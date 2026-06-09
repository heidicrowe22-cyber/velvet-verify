import { FastifyInstance, FastifyPluginOptions } from 'fastify';
import { prisma } from '@veritext/db';
import { authenticate } from '../middleware/auth';

export default async function adminRoutes(fastify: FastifyInstance, _options: FastifyPluginOptions) {
  fastify.addHook('preHandler', authenticate);

  // Middleware to check if user is an admin
  const isAdmin = async (request: any, reply: any) => {
    if (request.user.role === 'SUPER_ADMIN' || request.user.role === 'SCHOOL_ADMIN' || request.user.role === 'ENTERPRISE_ADMIN') {
      return;
    } else {
      return reply.status(403).send({ error: 'Forbidden: Admin access required' });
    }
  };

  // Get team members for a managed team
  fastify.get('/team/:teamId', { preHandler: [isAdmin] }, async (request, reply) => {
    const { teamId } = request.params as any;

    const team = await prisma.team.findUnique({
      where: { id: teamId },
      include: {
        members: {
          include: { user: true }
        }
      }
    });

    if (!team || team.adminId !== (request as any).user.id) {
      return reply.status(404).send({ error: 'Team not found or unauthorized' });
    }

    return reply.send(team);
  });

  // Aggregate usage stats for a team
  fastify.get('/team/:teamId/stats', { preHandler: [isAdmin] }, async (request, reply) => {
    const { teamId } = request.params as any;

    const team = await prisma.team.findUnique({
      where: { id: teamId },
      include: { members: true }
    });

    if (!team || team.adminId !== (request as any).user.id) {
      return reply.status(404).send({ error: 'Team not found or unauthorized' });
    }

    const memberIds = team.members.map((m: any) => m.userId);

    const totalScans = await prisma.scan.count({
      where: { userId: { in: memberIds } }
    });

    return reply.send({
      total_scans: totalScans,
      member_count: memberIds.length,
    });
  });
}
