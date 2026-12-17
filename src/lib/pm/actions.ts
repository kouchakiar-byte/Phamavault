"use server";

import { getUser } from "@/lib/auth";
import { databaseConfigured } from "@/lib/db";
import { sectionAccess } from "@/components/section-gate";
import { sectionMayWrite } from "./access.ts";
import { createProject, deleteProject, saveProject, setProjectShare, type PmUser } from "./store.ts";

async function writer(): Promise<PmUser | null> {
  if (!databaseConfigured()) return null;
  const user = await getUser().catch(() => null);
  if (!user) return null;
  const access = await sectionAccess("projects", { meter: false });
  if (!sectionMayWrite(access.kind)) return null;
  return { id: user.id, mobile: user.mobile, name: user.name };
}

export async function pmCreate(input: unknown) {
  const user = await writer();
  if (!user) return { ok: false as const, error: "denied" as const };
  return createProject(user, input);
}

export async function pmSave(id: string, input: unknown, version: number) {
  const user = await writer();
  if (!user) return { ok: false as const, error: "denied" as const };
  return saveProject(user, id, input, version);
}

export async function pmDelete(id: string) {
  const user = await writer();
  if (!user) return { ok: false as const, error: "denied" as const };
  return deleteProject(user, id);
}

export async function pmShare(id: string, shareSub: string | null) {
  const user = await writer();
  if (!user) return { ok: false as const, error: "denied" as const };
  return setProjectShare(user, id, shareSub);
}
