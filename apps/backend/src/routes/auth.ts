import { FastifyInstance, FastifyPluginOptions } from 'fastify';
import { supabase } from '../services/supabase';

export default async function authRoutes(fastify: FastifyInstance, _options: FastifyPluginOptions) {
  // Register with email and password
  fastify.post('/register', async (request, reply) => {
    const { email, password } = request.body as any;
    
    if (!email || !password) {
      return reply.status(400).send({ error: 'Email and password are required' });
    }

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
    });

    if (error) {
      return reply.status(400).send({ error: error.message });
    }

    return reply.status(201).send(data);
  });

  // Login with email and password
  fastify.post('/login', async (request, reply) => {
    const { email, password } = request.body as any;

    if (!email || !password) {
      return reply.status(400).send({ error: 'Email and password are required' });
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      return reply.status(401).send({ error: error.message });
    }

    return reply.send(data);
  });

  // Google SSO callback/exchange
  fastify.post('/google', async (request, reply) => {
    const { id_token } = request.body as any;

    if (!id_token) {
      return reply.status(400).send({ error: 'ID token is required' });
    }

    const { data, error } = await supabase.auth.signInWithIdToken({
      provider: 'google',
      token: id_token,
    });

    if (error) {
      return reply.status(401).send({ error: error.message });
    }

    return reply.send(data);
  });

  // Sign out
  fastify.post('/logout', async (_request, reply) => {
    const { error } = await supabase.auth.signOut();
    
    if (error) {
      return reply.status(400).send({ error: error.message });
    }

    return reply.send({ message: 'Logged out successfully' });
  });
}
