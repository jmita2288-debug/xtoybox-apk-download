import { ChevronDown, X } from "lucide-react";
import { useId, useState } from "react";
import { getLocale, t } from "@/lib/i18n";
import notice from "@/lib/site-notice.json";
import hanger from "./certificate-hanger.svg";
import "./certificate-notice.css";

function initiallyOpen(storageKey: string) {
  try {
    return window.localStorage.getItem(storageKey) !== "collapsed";
  } catch {
    return true;
  }
}

function formatBody(body: string) {
  return body.split(/\r?\n[ \t]*\r?\n+/).map((text) => text.trim()).filter(Boolean).map((paragraph, index) => (
    <p key={index}>{paragraph.split(/(\*\*[^*]+\*\*)/g).map((part, partIndex) => (
      part.startsWith("**") && part.endsWith("**") && part.length > 4
        ? <strong key={partIndex}>{part.slice(2, -2)}</strong>
        : part
    ))}</p>
  ));
}

export function CertificateNotice() {
  if (!notice.enabled) return null;
  const { title, body } = notice.locales[getLocale()];
  return <Notice key={notice.revision} revision={notice.revision} title={title} body={body} />;
}

function Notice({ revision, title, body }: { revision: string; title: string; body: string }) {
  const storageKey = `xtoybox-corrections-${revision}`;
  const [open, setOpen] = useState(() => initiallyOpen(storageKey));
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
    <aside className="xt-certificate" aria-label={t("Aviso do XTOYBOX")}>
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
            {open ? title : t("Aviso do XTOYBOX")}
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
            {formatBody(body)}
          </div>
        </div>
      </div>
    </aside>
  );
}
