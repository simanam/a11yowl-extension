// Clerk auth helper — stores/retrieves JWT from chrome.storage.local
// Full implementation in Phase C when Clerk integration is added

export async function getToken(): Promise<string | null> {
  return new Promise((resolve) => {
    chrome.storage.local.get('clerkToken', (data) => {
      resolve((data.clerkToken as string) || null);
    });
  });
}

export async function setToken(token: string, userId?: string): Promise<void> {
  await chrome.storage.local.set({
    clerkToken: token,
    ...(userId && { clerkUserId: userId }),
  });
}

export async function clearToken(): Promise<void> {
  await chrome.storage.local.remove(['clerkToken', 'clerkUserId']);
}

export async function isAuthenticated(): Promise<boolean> {
  const token = await getToken();
  return token !== null;
}
