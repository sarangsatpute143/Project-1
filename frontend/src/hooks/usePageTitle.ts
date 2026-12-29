import { useEffect } from "react";

const DEFAULT_TITLE = "MarketHub — Your Everyday Store";
const DEFAULT_DESCRIPTION =
  "MarketHub — Everyday groceries, home & living, personal care, electronics, and fashion delivered to your doorstep.";

function upsertMeta(selector: string, attrName: string, attrVal: string, content: string) {
  let tag = document.querySelector(selector) as HTMLMetaElement | null;
  if (!tag) {
    tag = document.createElement("meta");
    tag.setAttribute(attrName, attrVal);
    document.head.appendChild(tag);
  }
  tag.setAttribute("content", content);
}

/**
 * Updates the browser tab title and optional SEO/OpenGraph description metadata.
 */
export default function usePageTitle(
  title?: string,
  description?: string,
): void {
  useEffect(() => {
    const resolvedTitle = title ? `${title} | MarketHub` : DEFAULT_TITLE;
    const resolvedDesc = description || DEFAULT_DESCRIPTION;

    document.title = resolvedTitle;
    upsertMeta('meta[name="description"]', "name", "description", resolvedDesc);
    upsertMeta('meta[property="og:title"]', "property", "og:title", resolvedTitle);
    upsertMeta(
      'meta[property="og:description"]',
      "property",
      "og:description",
      resolvedDesc,
    );
  }, [title, description]);
}
