"use client";

import { useState } from "react";

/** Opens the phone's share sheet for one of our links, or copies it where there is none. */
export function useShare() {
  const [copied, setCopied] = useState(false);

  async function share(path: string) {
    const url = `${window.location.origin}/${path}`;
    try {
      if (navigator.share) return await navigator.share({ url });
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // The person closed the share sheet, or the browser blocked copying.
    }
  }

  return { copied, share };
}

/** The store's own link, with a button to share or copy it. */
export function CopyLink({ path }: { path: string }) {
  const { copied, share } = useShare();

  return (
    <div className="flex items-center gap-3 rounded-lg bg-mist p-2 pl-4">
      <a href={`/${path}`} className="min-w-0 flex-1 truncate font-medium hover:underline">
        beavance.online/{path}
      </a>
      <button type="button" onClick={() => share(path)} className="button min-h-11 px-6">
        <span aria-live="polite">{copied ? "Copied" : "Share"}</span>
      </button>
    </div>
  );
}
