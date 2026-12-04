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
        <Label small="Download para" big="Android" />
      </DownloadButton>
      {iosRelease ? (
        <DownloadButton
          variant="store"
          href={IOS_DOWNLOAD_URL}
          Icon={AppleIcon}
          aria-label={`Baixar XTOYBOX para iOS, versão ${iosRelease.version} (arquivo IPA)`}
        >
          <Label small={`Versão ${iosRelease.version}`} big="iOS" />
        </DownloadButton>
      ) : (
        <button
          className="xt-btn xt-btn--store xt-btn--soon"
          type="button"
          disabled
          aria-label={iosChecked ? "Download para iOS: em breve" : "Verificando download para iOS"}
        >
          <span className="xt-btn__icon" aria-hidden="true">
            <AppleIcon />
          </span>
          <Label small={iosChecked ? "Em breve" : "Verificando"} big="iOS" />
        </button>
      )}
      {extra}
    </div>
  );
}
