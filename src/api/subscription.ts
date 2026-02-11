import type { Subscription } from '../lib/types.ts';
import { apiRequest } from './client.ts';

export async function getSubscription(): Promise<Subscription> {
  return apiRequest<Subscription>('/extension/subscription');
}

export async function createCheckoutSession(plan: 'monthly' | 'annual'): Promise<{ url: string }> {
  return apiRequest<{ url: string }>('/extension/checkout', {
    method: 'POST',
    body: JSON.stringify({ plan }),
  });
}

export async function createPortalSession(): Promise<{ url: string }> {
  return apiRequest<{ url: string }>('/extension/portal', {
    method: 'POST',
  });
}
