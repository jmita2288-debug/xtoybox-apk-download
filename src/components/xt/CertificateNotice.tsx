import { ChevronDown, X } from "lucide-react";
import { useId, useState } from "react";
import { t } from "@/lib/i18n";
import hanger from "./certificate-hanger.svg";
import "./certificate-notice.css";

const storageKey = "xtoybox-corrections-2.2.1";

function initiallyOpen() {
  try {
    return window.localStorage.getItem(storageKey) !== "collapsed";
  } catch {
    return true;
  }
}

export function CertificateNotice() {
  const [open, setOpen] = useState(initiallyOpen);
  const messageId = useId();

  function setExpanded(expanded: boolean) {
    setOpen(expanded);
    try {
      if (expanded) window.localStorage.removeItem(storageKey);
      else window.localStorage.setItem(storageKey, "collapsed");
    } catch {
      // A placa continua funcionando mesmo com o armazenamento bloqueado.
    }
  }

  return (
    <aside className="xt-certificate" aria-label={t("Aviso · APK 2.2.1")}>
      <div className="xt-certificate__sign" data-open={open}>
        <img className="xt-certificate__hanger" src={hanger} width={360} height={72} alt="" />
        <div className="xt-certificate__face">
          <button
            type="button"
            aria-controls={messageId}
            aria-expanded={open}
            onClick={() => setExpanded(!open)}
            onKeyDown={(event) => {
              if (event.key === "Escape" && open) setExpanded(false);
            }}
          >
            <span aria-hidden="true">⚠️</span>
            {open ? t("2.2.1 — CORREÇÕES") : t("Aviso · APK 2.2.1")}
            {open ? (
              <>
                <span className="xt-sr">{t("Recolher aviso")}</span>
                <X size={18} aria-hidden="true" />
              </>
            ) : (
              <ChevronDown size={16} aria-hidden="true" />
            )}
          </button>
          <div id={messageId} className="xt-certificate__message" hidden={!open}>
            <p>{t("Teclado e mouse nativos restaurados (Fortnite, Call of Duty); nos demais jogos, controle emulado. Console/Mobile voltou no toque nativo (Genshin, Fortnite).")}</p>
            <p>{t("Nova categoria Jogos com teclado nativo, abaixo de Meus jogos. O aviso de desconexão mostra o motivo informado pelo Xbox.")}</p>
            <p>
              {t("Para ativar:")}{" "}
              <strong>{t("Configurações > Teclado e mouse > Nativo > Salvar.")}</strong>{" "}
              {t("Desculpem pelo transtorno.")}
            </p>
          </div>
        </div>
      </div>
    </aside>
  );
}
