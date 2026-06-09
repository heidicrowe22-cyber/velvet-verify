import Stripe from 'stripe';
import dotenv from 'dotenv';

dotenv.config();

const stripeSecretKey = process.env.STRIPE_SECRET_KEY || '';

if (!stripeSecretKey) {
  console.warn('Stripe secret key missing. Subscriptions will not work correctly.');
}

export const stripe = new Stripe(stripeSecretKey, {
  apiVersion: '2023-10-16', // Use version supported by installed types
});
