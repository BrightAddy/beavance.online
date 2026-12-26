import type { Platform } from "@/lib/catalogue";

const apps: Record<Platform, { start: string; username: RegExp; domain: RegExp }> = {
  TikTok: { start: "https://tiktok.com/@", username: /^[\w.]{2,24}$/, domain: /(^|\.)tiktok\.com$/ },
  Instagram: { start: "https://instagram.com/", username: /^[\w.]{1,30}$/, domain: /(^|\.)instagram\.com$/ },
  Facebook: { start: "https://facebook.com/", username: /^(?!.*\.php$)[a-z\d.]{5,50}$/i, domain: /(^|\.)(facebook|fb)\.com$/ },
};

const facebookSearch = "https://facebook.com/search/pages/?q=";
const link = /^(?:https?:\/\/)?((?:[a-z\d-]+\.)+com)(\/\S+)$/i;

/** The part of the link that is the same for everyone. */
export const linkStart = (app: Platform) => apps[app].start;

export const isLink = (typed: string) => link.test(typed.trim());

/** Takes a name out of a link to a page, so that only the name is left to edit. Leaves anything else as it is. */
export function pageName(app: Platform, typed: string) {
  if (typed.startsWith(facebookSearch)) return decodeURIComponent(typed.slice(facebookSearch.length));
  const [, domain, path] = typed.trim().match(link) ?? [];
  if (!domain || !apps[app].domain.test(domain.toLowerCase())) return typed.replace(/^\s*@?\s*/, "");
  const name = path.replace(/^\/@?/, "").replace(/\/?([?#].*)?$/, "");
  return apps[app].username.test(name) && (app !== "TikTok" || path.startsWith("/@")) ? name : typed;
}

/** The link to a page from what the seller typed. Gives null if it cannot be a page on that app. */
export function pageLink(app: Platform, typed: string) {
  const name = pageName(app, typed).trim();
  const [, domain, path] = name.match(link) ?? [];
  if (domain) return apps[app].domain.test(domain.toLowerCase()) ? `https://${domain.toLowerCase()}${path}` : null;

  if (apps[app].username.test(name)) return apps[app].start + name;
  // Facebook pages often go by a name with spaces, which has no link of its own, so look it up instead.
  if (app === "Facebook" && /^[^/:]{2,60}$/.test(name)) return facebookSearch + encodeURIComponent(name);
  return null;
}
