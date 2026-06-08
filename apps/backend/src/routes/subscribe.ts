import express, { Router } from 'express';
import { stripe } from '../services/stripe';

const router: Router = Router();

// Create a Stripe Checkout session
router.post('/checkout', async (req, res) => {
  const { plan_id, user_id, email } = req.body;

  if (!plan_id || !user_id) {
    return res.status(400).json({ error: 'Plan ID and User ID are required' });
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

    res.json({ checkout_url: session.url });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Stripe webhook handler
router.post('/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  const sig = req.headers['stripe-signature'] as string;
  const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET || '';

  let event;

  try {
    event = stripe.webhooks.constructEvent(req.body, sig, endpointSecret);
  } catch (err: any) {
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  // Handle the event
  switch (event.type) {
    case 'checkout.session.completed':
      const session = event.data.object as any;
      console.log(`Checkout session completed for user: ${session.client_reference_id}`);
      // Update user subscription in database
      break;
    case 'invoice.paid':
      // Handle recurring payment success
      break;
    case 'customer.subscription.deleted':
      // Handle subscription cancellation
      break;
    default:
      console.log(`Unhandled event type ${event.type}`);
  }

  res.json({ received: true });
});

export default router;
