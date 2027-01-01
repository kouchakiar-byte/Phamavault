import { API_URL } from "./theme";

export type MobileUser = {
  id: string;
  name: string;
  mobile: string;
  email: string | null;
  kind: string;
  org: string | null;
  subscription: { plan: string | null; status: string; endsAt: string | null };
};

async function request<T>(path: string, init: RequestInit & { token?: string | null } = {}): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  if (init.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  if (init.token) headers.set("Authorization", `Bearer ${init.token}`);
  const response = await fetch(`${API_URL}${path}`, { ...init, headers });
  const data = (await response.json().catch(() => ({}))) as T & { ok?: boolean; message?: string; code?: string };
  if (!response.ok && (data as { ok?: boolean }).ok !== true) {
    const error = new Error((data as { message?: string }).message || (data as { code?: string }).code || "request");
    (error as Error & { status: number; code?: string }).status = response.status;
    (error as Error & { code?: string }).code = (data as { code?: string }).code;
    throw error;
  }
  return data;
}

export const api = {
  login: (identifier: string, password: string) =>
    request<{ ok: true; token: string; user: MobileUser }>("/api/mobile/login", {
      method: "POST",
      body: JSON.stringify({ identifier, password }),
    }),
  registerCode: (email: string, locale: string) =>
    request<{ ok: true }>("/api/mobile/register-code", { method: "POST", body: JSON.stringify({ email, locale }) }),
  register: (body: Record<string, string>) =>
    request<{ ok: true; token: string; user: MobileUser }>("/api/mobile/register", { method: "POST", body: JSON.stringify(body) }),
  forgot: (email: string, locale: string) =>
    request<{ ok: true }>("/api/mobile/forgot", { method: "POST", body: JSON.stringify({ email, locale }) }),
  me: (token: string) => request<{ ok: true; user: MobileUser }>("/api/mobile/me", { token }),
  logout: (token: string) => request<{ ok: true }>("/api/mobile/logout", { method: "POST", token }),
  chat: (token: string | null, locale: string, messages: { role: "user" | "assistant"; content: string }[], attachments?: { name: string; mime: string; data: string }[]) =>
    request<{ ok: true; answer: string; language: string; remainingRequests?: number }>("/api/ai/chat", {
      method: "POST",
      token,
      body: JSON.stringify({ locale, messages, attachments }),
    }),
  saveConversation: (token: string, title: string, messages: { role: "user" | "assistant"; content: string }[]) =>
    request<{ ok: true }>("/api/ai/conversations", {
      method: "POST",
      token,
      body: JSON.stringify({ title, messages }),
    }),
  transcribe: (token: string | null, locale: string, audio: string) =>
    request<{ ok: true; text: string }>("/api/ai/transcribe", {
      method: "POST",
      token,
      body: JSON.stringify({ locale, audio }),
    }),
};
