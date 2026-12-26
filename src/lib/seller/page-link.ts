import type { Platform } from "@/lib/catalogue";

const apps: Record<Platform, { start: string; username: RegExp; domain: RegExp }> = {
  TikTok: { start: "https://www.tiktok.com/@", username: /^[\w.]{2,24}$/, domain: /(^|\.)tiktok\.com$/ },
  Instagram: { start: "https://www.instagram.com/", username: /^[\w.]{1,30}$/, domain: /(^|\.)instagram\.com$/ },
  Facebook: { start: "https://www.facebook.com/", username: /^[a-z\d.]{5,50}$/i, domain: /(^|\.)(facebook|fb)\.com$/ },
};

const facebookSearch = "https://www.facebook.com/search/pages/?q=";

/**
 * Turns the name a seller types into the link to their page. A pasted link works too.
 * Gives null if it cannot be a page on that app.
 */
export function pageLink(app: Platform, typed: string) {
  const name = typed.trim().replace(/^@\s*/, "");
  const { start, username, domain } = apps[app];

  const pasted = name.match(/^(?:https?:\/\/)?((?:[a-z\d-]+\.)+com)(\/\S+)$/i);
  if (pasted) return domain.test(pasted[1].toLowerCase()) ? `https://${pasted[1].toLowerCase()}${pasted[2]}` : null;

  if (username.test(name)) return start + name;
  // Facebook pages often go by a name with spaces, which has no link of its own, so look it up instead.
  if (app === "Facebook" && /^[^/:]{2,60}$/.test(name)) return facebookSearch + encodeURIComponent(name);
  return null;
}

/** The name to show for a saved link, or the whole link if it is not one that pageLink made from a name. */
export function pageName(app: Platform, link: string) {
  if (link.startsWith(facebookSearch)) return decodeURIComponent(link.slice(facebookSearch.length));
  const name = link.startsWith(apps[app].start) ? link.slice(apps[app].start.length) : "";
  return apps[app].username.test(name) ? name : link;
}
