export const PHARMACY_TABS = ["search", "interactions", "supplements", "dose", "compounding"] as const;
export type PharmacyTab = (typeof PHARMACY_TABS)[number];

export type PharmacySession = {
  revision: number;
  mounted: readonly PharmacyTab[];
};

/** Keep only visited panels mounted, within the current workspace instance. */
export function createPharmacySession(first: PharmacyTab): PharmacySession {
  return { revision: 0, mounted: [first] };
}

export function mountPharmacyTab(session: PharmacySession, tab: PharmacyTab): PharmacySession {
  return session.mounted.includes(tab) ? session : { ...session, mounted: [...session.mounted, tab] };
}

/** A fresh revision unmounts every old form, including the active one. */
export function resetPharmacySession(session: PharmacySession, active: PharmacyTab): PharmacySession {
  return { revision: session.revision + 1, mounted: [active] };
}
