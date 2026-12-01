/*
  Text helpers.
  [Anything in square brackets] is a placeholder from content.js. It is
  shown with a dashed underline so it is easy to spot and replace.
*/

import { ui } from "../content.js";

const PLACEHOLDER = /(\[[^\]]+\])/g;

export function Rich({ text }) {
  if (typeof text !== "string") return text ?? null;
  if (!text.includes("[")) return text;
  if (import.meta.env.PROD) return text.replace(PLACEHOLDER, "").trim() || null;
  return text.split(PLACEHOLDER).map((part, i) =>
    part.length > 2 && part.startsWith("[") && part.endsWith("]") ? (
      <span key={i} className="ph" title={ui.placeholderHint}>
        {part.slice(1, -1)}
      </span>
    ) : (
      part
    ),
  );
}


export const hasPlaceholder = (s) => typeof s === "string" && /\[[^\]]+\]/.test(s);

/** Pending-data text is hidden in production builds (shown in dev). */
export const isHiddenPending = (s) => import.meta.env.PROD && hasPlaceholder(s);

/** The text, or null when it is pending data hidden in production. */
export const visible = (s) => (isHiddenPending(s) ? null : s);

/** Text without brackets, for places that cannot show styling (titles, alt text). */
export const plain = (s) => (typeof s === "string" ? s.replace(/\[([^\]]*)\]/g, "$1") : "");

/** "A", "A and B", "A, B and C" */
export function joinNames(names) {
  if (names.length <= 1) return names.join("");
  return `${names.slice(0, -1).join(", ")}${ui.and}${names[names.length - 1]}`;
}

/** Fills {name} slots in an interface string: fill("{i} of {n}", { i: 1, n: 3 }). */
export const fill = (s, vars = {}) =>
  typeof s === "string" ? s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m)) : s;
