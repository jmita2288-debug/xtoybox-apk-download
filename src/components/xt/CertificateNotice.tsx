import { ChevronDown, X } from "lucide-react";
import { useId, useState } from "react";
import { t } from "@/lib/i18n";
import hanger from "./certificate-hanger.svg";
import "./certificate-notice.css";

const storageKey = "xtoybox-certificate-2.2.0";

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
    <aside className="xt-certificate" aria-label={t("Aviso · APK 2.2.0")}>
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
            {open ? t("ATENÇÃO, GALERA!") : t("Aviso · APK 2.2.0")}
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
            <p>{t("O XTOYBOX recebeu um novo certificado.")}</p>
            <p>{t("Baixe o APK novo, versão 2.2.0, e desinstale a versão 2.1.0.")}</p>
            <p>
              {t("Você vai precisar entrar na sua conta de novo.")}{" "}
              <strong>{t("Salve seus clipes antes de desinstalar.")}</strong>{" "}
              {t("Seus jogos salvos ficam no Xbox e não são apagados.")}
            </p>
          </div>
        </div>
      </div>
    </aside>
  );
}
