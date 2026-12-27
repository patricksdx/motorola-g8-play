import type { AuthUser } from "@/lib/auth";

export async function signInEmail(
  email: string,
  password: string,
): Promise<AuthUser> {
  const res = await fetch("/api/auth/sign-in/email", {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    user?: AuthUser;
    message?: string;
  };
  if (!res.ok || !data.user) {
    throw new Error(data.message ?? "Credenciales inválidas");
  }
  return data.user;
}

export async function signOutSession(): Promise<void> {
  await fetch("/api/auth/sign-out", {
    method: "POST",
    credentials: "include",
  });
}
