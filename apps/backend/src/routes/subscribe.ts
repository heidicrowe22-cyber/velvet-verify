import { FastifyInstance, FastifyPluginOptions } from 'fastify';
import { stripe } from '../services/stripe';

export default async function subscribeRoutes(fastify: FastifyInstance, _options: FastifyPluginOptions) {
  // Create a Stripe Checkout session
  fastify.post('/checkout', async (request, reply) => {
    const { plan_id, user_id, email } = request.body as any;

    if (!plan_id || !user_id) {
      return reply.status(400).send({ error: 'Plan ID and User ID are required' });
    }

    try {
      const session = await stripe.checkout.sessions.create({
        payment_method_types: ['card'],
        line_items: [
          {
            price: plan_id,
            quantity: 1,
          },
        ],
        mode: 'subscription',
        success_url: `${process.env.FRONTEND_URL}/success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${process.env.FRONTEND_URL}/cancel`,
        customer_email: email,
        client_reference_id: user_id,
        metadata: {
          userId: user_id,
        },
      });

      return reply.send({ checkout_url: session.url });
    } catch (error: any) {
      return reply.status(500).send({ error: error.message });
    }
  });

  // Stripe webhook handler
  fastify.post('/webhook', async (request, reply) => {
    const sig = request.headers['stripe-signature'] as string;
    const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET || '';

    let event;

    try {
      // In a real Fastify app with raw body support:
      // event = stripe.webhooks.constructEvent((request as any).rawBody, sig, endpointSecret);
      
      // Placeholder for development without raw body plugin
      console.log('Webhook received, signature verification skipped in development');
      event = request.body as any;
    } catch (err: any) {
      return reply.status(400).send(`Webhook Error: ${err.message}`);
    }

    // Handle the event
    switch (event.type) {
      case 'checkout.session.completed':
        const session = event.data.object as any;
        console.log(`Checkout session completed for user: ${session.client_reference_id}`);
        break;
      default:
        console.log(`Unhandled event type ${event.type}`);
    }

    return reply.send({ received: true });
  });
}
