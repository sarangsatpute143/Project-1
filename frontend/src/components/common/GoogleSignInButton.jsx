import { useEffect, useRef } from "react";

const GOOGLE_SCRIPT_ID = "markethub-google-identity";

function GoogleGlyph() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
      />
    </svg>
  );
}

/**
 * Renders the Google Sign-In button using Google Identity Services when configured,
 * or a styled fallback button informing the user to set VITE_GOOGLE_CLIENT_ID.
 */
export default function GoogleSignInButton({
  onCredential,
  onError,
  disabled = false,
  buttonText = "continue_with",
  dividerLabel = "or",
  fallbackLabel = "Continue with Google",
}) {
  const containerRef = useRef(null);
  const onCredentialRef = useRef(onCredential);
  const onErrorRef = useRef(onError);
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

  useEffect(() => {
    onCredentialRef.current = onCredential;
  }, [onCredential]);

  useEffect(() => {
    onErrorRef.current = onError;
  }, [onError]);

  useEffect(() => {
    if (!clientId) return;

    let isMounted = true;
    let script = document.getElementById(GOOGLE_SCRIPT_ID);

    function renderButton() {
      const googleId = window.google?.accounts?.id;
      if (!isMounted || !googleId || !containerRef.current) return;

      containerRef.current.innerHTML = "";

      googleId.initialize({
        client_id: clientId,
        callback: async (response) => {
          if (!isMounted) return;
          try {
            await onCredentialRef.current?.(response.credential);
          } catch (err) {
            if (isMounted) {
              onErrorRef.current?.(
                err?.message || "Google sign-in could not be completed.",
              );
            }
          }
        },
      });

      googleId.renderButton(containerRef.current, {
        theme: "outline",
        size: "large",
        width: 340,
        text: buttonText,
        shape: "pill",
      });
    }

    if (window.google?.accounts?.id) {
      renderButton();
    } else {
      if (!script) {
        script = document.createElement("script");
        script.id = GOOGLE_SCRIPT_ID;
        script.src = "https://accounts.google.com/gsi/client";
        script.async = true;
        script.defer = true;
        document.head.appendChild(script);
      }

      script.addEventListener("load", renderButton, { once: true });
    }

    return () => {
      isMounted = false;
      script?.removeEventListener("load", renderButton);
    };
  }, [clientId, buttonText]);

  return (
    <>
      <div className="login-divider">
        <span>{dividerLabel}</span>
      </div>

      {clientId ? (
        <div className="login-google-wrap" ref={containerRef} />
      ) : (
        <button
          type="button"
          className="login-google-fallback-btn"
          disabled={disabled}
          onClick={() =>
            onErrorRef.current?.(
              "Google Sign-In is not configured yet. Add VITE_GOOGLE_CLIENT_ID to frontend/.env.",
            )
          }
        >
          <GoogleGlyph />
          <span>{fallbackLabel}</span>
        </button>
      )}
    </>
  );
}
