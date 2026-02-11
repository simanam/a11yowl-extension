import { useState, useEffect } from 'react';

interface AuthState {
  isSignedIn: boolean;
  token: string | null;
  userId: string | null;
}

export function useAuth() {
  const [auth, setAuth] = useState<AuthState>({
    isSignedIn: false,
    token: null,
    userId: null,
  });

  useEffect(() => {
    // Check stored auth state on mount
    chrome.storage.local.get(['clerkToken', 'clerkUserId'], (data) => {
      if (data.clerkToken) {
        setAuth({
          isSignedIn: true,
          token: data.clerkToken as string,
          userId: (data.clerkUserId as string) || null,
        });
      }
    });

    // Listen for auth state changes
    const listener = (changes: { [key: string]: chrome.storage.StorageChange }) => {
      if (changes.clerkToken) {
        const token = changes.clerkToken.newValue as string | undefined;
        setAuth({
          isSignedIn: !!token,
          token: token ?? null,
          userId: null,
        });
      }
    };
    chrome.storage.local.onChanged.addListener(listener);
    return () => chrome.storage.local.onChanged.removeListener(listener);
  }, []);

  function signIn() {
    // Open sign-in page in new tab (Phase C implementation)
    chrome.tabs.create({ url: `${import.meta.env.VITE_API_URL || 'https://a11yowl.ai'}/sign-in?source=extension` });
  }

  function signOut() {
    chrome.storage.local.remove(['clerkToken', 'clerkUserId']);
    setAuth({ isSignedIn: false, token: null, userId: null });
  }

  return { ...auth, signIn, signOut };
}
