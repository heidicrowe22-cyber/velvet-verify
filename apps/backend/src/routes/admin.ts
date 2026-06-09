import { Router } from 'express';
import { prisma } from '@veritext/db';
import { authenticate } from '../middleware/auth';

const router: Router = Router();

// Middleware to check if user is an admin
const isAdmin = (req: any, _res: any, next: any) => {
  if (req.user.role === 'SUPER_ADMIN' || req.user.role === 'SCHOOL_ADMIN' || req.user.role === 'ENTERPRISE_ADMIN') {
    next();
  } else {
    _res.status(403).json({ error: 'Forbidden: Admin access required' });
  }
};

// Get team members for a managed team
router.get('/team/:teamId', authenticate, isAdmin, async (req: any, res) => {
  const { teamId } = req.params;

  const team = await prisma.team.findUnique({
    where: { id: teamId },
    include: {
      members: {
        include: { user: true }
      }
    }
  });

  if (!team || team.adminId !== req.user.id) {
    return res.status(404).json({ error: 'Team not found or unauthorized' });
  }

  res.json(team);
});

// Aggregate usage stats for a team
router.get('/team/:teamId/stats', authenticate, isAdmin, async (req: any, res) => {
  const { teamId } = req.params;

  const team = await prisma.team.findUnique({
    where: { id: teamId },
    include: { members: true }
  });

  if (!team || team.adminId !== req.user.id) {
    return res.status(404).json({ error: 'Team not found or unauthorized' });
  }

  const memberIds = team.members.map((m: any) => m.userId);

  const totalScans = await prisma.scan.count({
    where: { userId: { in: memberIds } }
  });

  res.json({
    total_scans: totalScans,
    member_count: memberIds.length,
  });
});

export default router;
