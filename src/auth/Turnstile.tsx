import { useEffect, useRef, useState } from "react";
import { text } from "../i18n/text";

type TurnstileApi = {
  render: (
    container: HTMLElement,
    options: {
      sitekey: string;
      callback: (token: string) => void;
      "expired-callback": () => void;
      "error-callback": () => void;
    },
  ) => string;
  remove: (widgetId: string) => void;
};

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const SITE_KEY = import.meta.env["VITE_TURNSTILE_SITE_KEY"] ?? "";
const SCRIPT_URL = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

let scriptLoading: Promise<TurnstileApi> | null = null;

// The script is added once, and only when a widget is first needed.
function loadTurnstile(): Promise<TurnstileApi> {
  scriptLoading ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT_URL;
    script.async = true;
    script.onload = () => {
      if (window.turnstile) resolve(window.turnstile);
      else reject(new Error("Turnstile script loaded without window.turnstile"));
    };
    script.onerror = () => {
      scriptLoading = null;
      reject(new Error("Turnstile script failed to load"));
    };
    document.head.append(script);
  });
  return scriptLoading;
}

type TurnstileProps = { onToken: (token: string | null) => void };

export function Turnstile({ onToken }: TurnstileProps) {
  const container = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const onTokenRef = useRef(onToken);

  useEffect(() => {
    onTokenRef.current = onToken;
  });

  useEffect(() => {
    const element = container.current;
    if (!element) return;
    let widgetId: string | null = null;
    let removed = false;
    const fail = () => {
      setFailed(true);
      onTokenRef.current(null);
    };
    loadTurnstile()
      .then((api) => {
        if (removed) return;
        widgetId = api.render(element, {
          sitekey: SITE_KEY,
          callback: (token) => {
            setFailed(false);
            onTokenRef.current(token);
          },
          "expired-callback": () => onTokenRef.current(null),
          "error-callback": fail,
        });
      })
      .catch(fail);
    return () => {
      removed = true;
      if (widgetId !== null) window.turnstile?.remove(widgetId);
    };
  }, []);

  return (
    <>
      <div ref={container} />
      {failed && <p role="alert">{text.auth.captchaFailed}</p>}
    </>
  );
}
