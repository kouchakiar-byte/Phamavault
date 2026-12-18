import type { Handbook } from "@/data";

/** Fragment id of a handbook on the handbooks page, e.g. "hb-solid-dosage-forms". */
export const handbookAnchor = (h: Pick<Handbook, "title">) =>
  `hb-${h.title.en.toLowerCase().replace(/[^a-z]+/g, "-").replace(/^-|-$/g, "")}`;

/** Fragment id of one topic, so a citation can open that topic rather than only the handbook. */
export function topicAnchor(handbook: Pick<Handbook, "title">, topic: { title: { en: string } }): string {
  const slug = topic.title.en.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return `${handbookAnchor(handbook)}--${slug || "topic"}`;
}
