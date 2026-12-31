import AsyncStorage from "@react-native-async-storage/async-storage";
import { API_URL } from "./theme";

const CACHE_KEY = "pv_content_bundle";

export type ContentBundle = {
  version: string;
  revision: string;
  nav: { key: string; title: { en: string; fa: string }; items: { key: string; href: string | null; label: { en: string; fa: string } }[] }[];
  news: {
    articles: { slug: string; title: string; description: string; intro: string; dateFa: string }[];
    stories: { id: string; title: string; intro: string; category: string }[];
  };
  calculators: {
    items: { key: string; group: string; label: { en: string; fa: string }; title: { en: string; fa: string } }[];
  };
  pharmacy: {
    supplements: {
      id: string;
      ingredients: string[];
      drugs: { en: string; fa: string };
      severity: string;
      grade: string;
      primarySource: string;
      effect: { en: string; fa: string };
      action: { en: string; fa: string };
      refs: { label: string; url: string; citation: string | null }[];
    }[];
  };
};

/** Loads the server bundle when its revision changes. Returns the cached or fresh bundle, or null to use the packaged copy. */
export async function syncContent(): Promise<ContentBundle | null> {
  const cached = await AsyncStorage.getItem(CACHE_KEY);
  const local = cached ? (JSON.parse(cached) as ContentBundle) : null;
  try {
    const manifest = await fetch(`${API_URL}/api/mobile/v1/manifest`);
    if (!manifest.ok) return local;
    const stamp = (await manifest.json()) as { revision?: string };
    if (local && stamp.revision && local.revision === stamp.revision) return local;
    const content = await fetch(`${API_URL}/api/mobile/v1/content`);
    if (!content.ok) return local;
    const bundle = (await content.json()) as ContentBundle & { ok?: boolean };
    if (!bundle.revision || !bundle.nav) return local;
    await AsyncStorage.setItem(CACHE_KEY, JSON.stringify(bundle));
    return bundle;
  } catch {
    return local;
  }
}
