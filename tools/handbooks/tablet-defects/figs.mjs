import { readFileSync } from "node:fs";
import { fig } from "./lib.mjs";

const jpeg = (name) => readFileSync(new URL(`./img/${name}.jpg`, import.meta.url)).toString("base64");

/** One approved schematic, full content width, at the opening of its defect chapter. */
export function defectPhoto(name, num, caption) {
  const alt = caption.replace(/<[^>]+>/g, "");
  return fig(
    `<img src="data:image/jpeg;base64,${jpeg(name)}" alt="${alt}" width="1152" height="864"/>`,
    num,
    caption,
  );
}
