import { Router } from 'express';
import { supabase } from '../services/supabase';

const router: Router = Router();

// Register with email and password
router.post('/register', async (req, res) => {
  const { email, password } = req.body;
  
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
  });

  if (error) {
    return res.status(400).json({ error: error.message });
  }

  res.status(201).json(data);
});

// Login with email and password
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    return res.status(401).json({ error: error.message });
  }

  res.json(data);
});

// Google SSO callback/exchange
router.post('/google', async (req, res) => {
  const { id_token } = req.body;

  if (!id_token) {
    return res.status(400).json({ error: 'ID token is required' });
  }

  const { data, error } = await supabase.auth.signInWithIdToken({
    provider: 'google',
    token: id_token,
  });

  if (error) {
    return res.status(401).json({ error: error.message });
  }

  res.json(data);
});

// Sign out
router.post('/logout', async (_req, res) => {
  const { error } = await supabase.auth.signOut();
  
  if (error) {
    return res.status(400).json({ error: error.message });
  }

  res.json({ message: 'Logged out successfully' });
});

export default router;
