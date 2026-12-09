import { useEffect, useState } from "react";
import { getLocale, localPath, preferredLocale, saveLocale, t, type Locale } from "@/lib/i18n";
import "./language.css";

function currentHref() {
  return window.location.pathname + window.location.search + window.location.hash;
}

export function LanguageSelect() {
  const locale = getLocale();
  return (
    <select className="xt-language" aria-label={t("Idioma")} value={locale}
      onChange={(event) => {
        const next = event.target.value as Locale;
        saveLocale(next);
        window.location.assign(localPath(currentHref(), next));
      }}>
      <option value="pt-BR" lang="pt-BR">PT</option>
      <option value="en" lang="en">EN</option>
      <option value="es" lang="es">ES</option>
    </select>
  );
}
export function LanguageSuggestion() {
  const [suggested, setSuggested] = useState<Locale | null>(null);
  const current = getLocale();
  useEffect(() => {
    const preferred = preferredLocale();
    if (preferred !== current) setSuggested(preferred);
  }, [current]);
  if (!suggested) return null;
  const prompt = suggested === "en" ? "View in English" : suggested === "es" ? "Ver en español" : "Ver em português";
  return (
    <aside className="xt-language-suggestion" aria-label={t("Idioma")}>
      <a href={localPath(currentHref(), suggested)} lang={suggested} onClick={() => saveLocale(suggested)}>{prompt}</a>
      <button type="button" onClick={() => { saveLocale(current); setSuggested(null); }}>{t("Continuar neste idioma")}</button>
    </aside>
  );
}
