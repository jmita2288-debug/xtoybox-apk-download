import { t, getLocale, localPath, hasTranslation } from "@/lib/i18n";
import { useEffect, useState, type ReactNode } from "react";
import { DownloadButton } from "./DownloadButton";
import { AndroidIcon, AppleIcon } from "./icons";
import { IOS_DOWNLOAD_URL, fetchIosRelease, initialIosRelease, type IosRelease } from "@/lib/iosRelease";

function Label({ small, big }: { small: string; big: string }) {
  return (
    <span className="xt-store__label">
      <small>{small}</small>
      <b>{big}</b>
    </span>
  );
}

export function StoreButtons({ className = "", extra }: { className?: string; extra?: ReactNode }) {
  // A versão publicada no deploy aparece de imediato; a consulta confirma (ou atualiza) em seguida.
  const [iosRelease, setIosRelease] = useState<IosRelease | null>(() => initialIosRelease());
  const [iosChecked, setIosChecked] = useState(() => initialIosRelease() !== null);

  useEffect(() => {
    let active = true;
    fetchIosRelease().then((release) => {
      if (!active) return;
      // Uma falha de rede não esconde um IPA que o deploy já sabe que existe.
      if (release) setIosRelease(release);
      setIosChecked(true);
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className={`xt-stores ${className}`.trim()}>
      <DownloadButton variant="store" className="xt-btn--live" href="/api/download" Icon={AndroidIcon}>
        <Label small={t("Download para")} big="Android" />
      </DownloadButton>
      {iosRelease ? (
        <DownloadButton
          variant="store"
          href={IOS_DOWNLOAD_URL}
          Icon={AppleIcon}
          aria-label={t("Baixar XTOYBOX para iOS, versão {version} (arquivo IPA)", { version: iosRelease.version })}
        >
          <Label small={t("Versão {version}", { version: iosRelease.version })} big="iOS" />
        </DownloadButton>
      ) : (
        <button
          className="xt-btn xt-btn--store xt-btn--soon"
          type="button"
          disabled
          aria-label={iosChecked ? t("Download para iOS: em breve") : t("Verificando download para iOS")}
        >
          <span className="xt-btn__icon" aria-hidden="true">
            <AppleIcon />
          </span>
          <Label small={iosChecked ? t("Em breve") : t("Verificando")} big="iOS" />
        </button>
      )}
      {extra}
    </div>
  );
}
