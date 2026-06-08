import { Router } from 'express';
// import { detectAI } from '@veritext/detection-engine'; // Future integration

const router: Router = Router();

router.post('/', async (req, res) => {
  const { text, metadata } = req.body;

  if (!text) {
    return res.status(400).json({ error: 'Text is required for detection' });
  }

  // Placeholder for actual AI detection logic
  // In a real scenario, this would call the detection engine
  console.log(`Cloud detection requested for document: ${metadata?.filename || 'unknown'}`);
  
  // Dummy response matching the API contract
  const dummyResult = {
    scan_id: crypto.randomUUID(),
    overall_score: 0.85,
    sentences: [
      {
        text: "This is a placeholder sentence.",
        score: 0.12,
        ai_generated: false
      },
      {
        text: "The backend is currently in development.",
        score: 0.95,
        ai_generated: true
      }
    ],
    summary: "This is a dummy response. The detection engine integration is pending."
  };

  res.json(dummyResult);
});

export default router;
