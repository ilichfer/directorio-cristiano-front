/**
 * Inicio de sesión con Google: vía real (Google Identity Services) cuando
 * VITE_GOOGLE_CLIENT_ID está configurado, vía de demostración si no.
 * Ver specs/001-redesign-google-login/research.md.
 */

export function isGoogleConfigured(): boolean {
  return Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID);
}

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: {
            client_id: string;
            callback: (response: { credential: string }) => void;
          }) => void;
          renderButton: (
            parent: HTMLElement,
            options: {
              theme?: string;
              size?: string;
              shape?: string;
              text?: string;
              width?: number;
              locale?: string;
            },
          ) => void;
        };
      };
    };
  }
}

let scriptPromise: Promise<void> | null = null;

function loadGoogleScript(): Promise<void> {
  if (scriptPromise) return scriptPromise;
  scriptPromise = new Promise((resolve, reject) => {
    if (document.getElementById('google-identity-script')) {
      resolve();
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.id = 'google-identity-script';
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('No se pudo cargar Google Identity Services'));
    document.head.appendChild(script);
  });
  return scriptPromise;
}

/**
 * Dibuja el botón real de Google dentro de `container` y llama a `onCredential`
 * con el ID token cuando la persona completa el consentimiento. Solo debe
 * llamarse cuando `isGoogleConfigured()` es true.
 */
export async function renderGoogleButton(
  container: HTMLElement,
  onCredential: (idToken: string) => void,
): Promise<void> {
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID as string;
  await loadGoogleScript();
  const google = window.google;
  if (!google) {
    throw new Error('Google Identity Services no está disponible');
  }
  google.accounts.id.initialize({
    client_id: clientId,
    callback: (response) => onCredential(response.credential),
  });
  container.innerHTML = '';
  google.accounts.id.renderButton(container, {
    theme: 'outline',
    size: 'large',
    shape: 'rectangular',
    text: 'continue_with',
    locale: 'es',
    width: 320,
  });
}

export interface DemoAccount {
  email: string;
  displayName: string;
}

/** Cuentas de ejemplo mostradas mientras no hay un Client ID real configurado. */
export const DEMO_ACCOUNTS: DemoAccount[] = [
  { email: 'maria.torres@ejemplo.com', displayName: 'María Torres' },
  { email: 'benjamin.soto@ejemplo.com', displayName: 'Benjamín Soto' },
  { email: 'francisca.leal@ejemplo.com', displayName: 'Francisca Leal' },
];
