import type { Platform } from "@/lib/catalogue";
import { isLink, linkStart, pageLink, pageName } from "@/lib/seller/page-link";
import { Field, linkBox, linkInput } from "./fields";

/** Asks for the seller's name on one app. The start of the link stays in the box, so typing the name completes it. */
export function PageField({ platform, value, onChange }: { platform: Platform; value: string; onChange: (value: string) => void }) {
  const url = pageLink(platform, value);
  return (
    <Field
      label={`Your ${platform} name`}
      help={
        url ? (
          <>
            {platform === "Facebook" && /\s/.test(value.trim())
              ? "Facebook links have no spaces, so we will search Facebook for this name."
              : "We will look at this page to check your store is yours."}{" "}
            <a href={url} target="_blank" rel="noopener noreferrer" className="font-medium text-ink underline underline-offset-4">
              See what it opens
            </a>
          </>
        ) : (
          `Type your ${platform} name to finish the link.`
        )
      }
    >
      {(props) => (
        <span className={linkBox}>
          {!isLink(value) && <span className="text-muted">{linkStart(platform)}</span>}
          <input
            {...props}
            required
            maxLength={300}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            placeholder="amascloset"
            value={value}
            onChange={(event) => onChange(pageName(platform, event.target.value))}
            className={linkInput}
          />
        </span>
      )}
    </Field>
  );
}
