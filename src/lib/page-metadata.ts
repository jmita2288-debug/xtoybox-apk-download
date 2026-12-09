import { localPath, getLocale } from "./i18n";
import { useEffect } from "react";

function upsertMeta(attribute: "name" | "property", key: string, content: string) {
  let element = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`);
  if (!element) {
    element = document.createElement("meta");
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }
  element.content = content;
}

/** Título, descrição, Open Graph e canonical da página (mesmo comportamento das páginas legais). */
export function usePageMetadata(title: string, description: string, path: string) {
  useEffect(() => {
    document.title = title;
    upsertMeta("name", "description", description);
    upsertMeta("property", "og:title", title);
    upsertMeta("property", "og:description", description);
    upsertMeta("name", "twitter:title", title);
    upsertMeta("name", "twitter:description", description);
    upsertMeta("property", "og:locale", getLocale() === "pt-BR" ? "pt_BR" : getLocale() === "en" ? "en_US" : "es_ES");
    upsertMeta("property", "og:url", `https://xtoybox.cloud${localPath(path)}`);

    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.rel = "canonical";
      document.head.appendChild(canonical);
    }
    canonical.href = `https://xtoybox.cloud${localPath(path)}`;
  }, [description, path, title]);
}
