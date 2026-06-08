import { Router } from 'express';
import { prisma } from '@veritext/db';
import { authenticate } from '../middleware/auth';

const router: Router = Router();

// Get current user profile
router.get('/me', authenticate, async (req: any, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user.id },
    include: { subscription: true },
  });

  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  res.json(user);
});

// Get user scan history
router.get('/scans', authenticate, async (req: any, res) => {
  const scans = await prisma.scan.findMany({
    where: { userId: req.user.id },
    orderBy: { createdAt: 'desc' },
  });

  res.json(scans);
});

// Get user usage stats
router.get('/usage', authenticate, async (req: any, res) => {
  const subscription = await prisma.subscription.findUnique({
    where: { userId: req.user.id },
  });

  // Simplified usage tracking
  const scanCount = await prisma.scan.count({
    where: { userId: req.user.id },
  });

  res.json({
    scans_used: scanCount,
    scans_limit: subscription?.plan === 'INDIVIDUAL' ? 100 : 0,
    plan: subscription?.plan || 'FREE',
  });
});

export default router;
