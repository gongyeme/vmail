import { useEffect } from "react";
import {
  buildHreflangLinks,
  resolvePublicRoute,
} from "../../../shared/seo";

function upsertMeta(selector: string, attrs: Record<string, string>) {
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement("meta");
    document.head.appendChild(el);
  }
  for (const [key, value] of Object.entries(attrs)) {
    el.setAttribute(key, value);
  }
}

function upsertLink(selector: string, attrs: Record<string, string>) {
  let el = document.head.querySelector<HTMLLinkElement>(selector);
  if (!el) {
    el = document.createElement("link");
    document.head.appendChild(el);
  }
  for (const [key, value] of Object.entries(attrs)) {
    el.setAttribute(key, value);
  }
}

export function useSeoHead(pathname: string) {
  useEffect(() => {
    const page = resolvePublicRoute(pathname);
    const origin = window.location.origin;
    const canonicalUrl = new URL(page.canonicalPath, origin).href;

    // 访客专用域名：独立品牌名，不沿用主站 SEO 标题。
    const guestHosts = window.__VMAIL_CONFIG__?.guestDomains ?? [];
    const currentHost = window.location.hostname.toLowerCase().split(":")[0];
    const isGuest = guestHosts.includes(currentHost);
    const siteTitle = isGuest ? "邮闪闪⚡️" : page.title;

    document.title = siteTitle;
    document.documentElement.lang = page.htmlLang;

    if (isGuest) {
      upsertLink('link[rel="icon"]', {
        rel: "icon",
        type: "image/x-icon",
        href: "/favicon-guest.ico",
      });
      upsertLink('link[rel="apple-touch-icon"]', {
        rel: "apple-touch-icon",
        href: "/logo-guest-touch.png",
      });
    }

    upsertMeta('meta[name="description"]', {
      name: "description",
      content: page.description,
    });
    upsertMeta('meta[name="robots"]', {
      name: "robots",
      content: page.robots,
    });
    upsertMeta('meta[property="og:title"]', {
      property: "og:title",
      content: siteTitle,
    });
    upsertMeta('meta[property="og:description"]', {
      property: "og:description",
      content: page.description,
    });
    upsertMeta('meta[property="og:url"]', {
      property: "og:url",
      content: canonicalUrl,
    });
    upsertMeta('meta[name="twitter:title"]', {
      name: "twitter:title",
      content: siteTitle,
    });
    upsertMeta('meta[name="twitter:description"]', {
      name: "twitter:description",
      content: page.description,
    });

    const existingCanonical = document.head.querySelector<HTMLLinkElement>(
      'link[rel="canonical"]',
    );
    if (page.robots === "index, follow") {
      upsertLink('link[rel="canonical"]', {
        rel: "canonical",
        href: canonicalUrl,
      });
    } else if (existingCanonical) {
      existingCanonical.remove();
    }

    document.head
      .querySelectorAll('link[rel="alternate"][hreflang]')
      .forEach((node) => node.remove());

    if (page.includeHreflang) {
      for (const alternate of buildHreflangLinks(origin)) {
        const link = document.createElement("link");
        link.rel = "alternate";
        link.hreflang = alternate.hreflang;
        link.href = alternate.href;
        document.head.appendChild(link);
      }
    }
  }, [pathname]);
}
