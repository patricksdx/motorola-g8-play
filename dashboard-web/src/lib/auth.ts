export interface AuthUser {
  id: string;
  email: string;
  name: string;
}

export async function fetchCurrentUser(): Promise<AuthUser | null> {
  const res = await fetch("/api/me", {
    credentials: "include",
    cache: "no-store",
  });
  if (res.status === 401) return null;
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = (await res.json()) as { user: AuthUser };
  return data.user;
}
