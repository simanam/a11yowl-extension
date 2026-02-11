import { useState, useEffect } from 'react';
import type { Subscription } from '../../lib/types.ts';

const DEFAULT_SUBSCRIPTION: Subscription = {
  tier: 'free',
  expires_at: null,
  plan: null,
  usage: { fixes_today: 0, fixes_limit: 0, alts_today: 0, alts_limit: 0 },
};

export function useSubscription() {
  const [subscription, setSubscription] = useState<Subscription>(DEFAULT_SUBSCRIPTION);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Check stored subscription on mount
    chrome.storage.local.get('subscription', (data) => {
      if (data.subscription) {
        setSubscription(data.subscription as Subscription);
      }
    });
  }, []);

  async function refreshSubscription() {
    setLoading(true);
    try {
      chrome.runtime.sendMessage({ type: 'GET_SUBSCRIPTION' });
    } finally {
      setLoading(false);
    }
  }

  const isPro = subscription.tier === 'pro';

  return { subscription, isPro, loading, refreshSubscription };
}
