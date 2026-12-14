import React, { useEffect, useRef, useState } from "react";
import { User } from "../types";
import { X, ShieldAlert, CheckCircle2 } from "lucide-react";
import { motion } from "motion/react";
import { authService, profileToUser } from "../services/auth";
import { isGoogleConfigured, renderGoogleButton, DEMO_ACCOUNTS, DemoAccount } from "../lib/googleAuth";

interface AuthModalProps {
  onClose: () => void;
  onSuccess: (user: User) => void;
}

function GoogleGlyph({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 18 18" aria-hidden="true">
      <path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.9c1.7-1.57 2.7-3.87 2.7-6.62z" />
      <path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.9-2.26c-.8.54-1.84.86-3.06.86-2.35 0-4.34-1.59-5.05-3.72H.95v2.33A9 9 0 0 0 9 18z" />
      <path fill="#FBBC05" d="M3.95 10.7A5.4 5.4 0 0 1 3.67 9c0-.59.1-1.17.28-1.7V4.97H.95A9 9 0 0 0 0 9c0 1.45.35 2.83.95 4.03z" />
      <path fill="#EA4335" d="M9 3.58c1.32 0 2.51.46 3.44 1.35l2.58-2.58C13.46.89 11.43 0 9 0A9 9 0 0 0 .95 4.97L3.95 7.3C4.66 5.17 6.65 3.58 9 3.58z" />
    </svg>
  );
}

export default function AuthModal({ onClose, onSuccess }: AuthModalProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [showDemoPicker, setShowDemoPicker] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [userType, setUserType] = useState<"buyer" | "entrepreneur">("buyer");
  const [church, setChurch] = useState("");
  const [pastorName, setPastorName] = useState("");
  const [integritySigned, setIntegritySigned] = useState(false);
  const [error, setError] = useState("");
  const [sucMessage, setSucMessage] = useState("");

  const googleButtonRef = useRef<HTMLDivElement>(null);
  const googleConfigured = isGoogleConfigured();

  useEffect(() => {
    if (!googleConfigured || !googleButtonRef.current) return;
    renderGoogleButton(googleButtonRef.current, handleGoogleCredential).catch(() => {
      setError("No se pudo cargar el inicio de sesión de Google. Intenta de nuevo.");
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [googleConfigured]);

  // Tras cualquier inicio de sesión, el perfil (cliente, emprendedor, moderador) se lee del backend,
  // nunca se arma a mano: así "Mi negocio" y "Moderación" aparecen sin recargar.
  const loadSessionUser = async (): Promise<User> => profileToUser(await authService.getProfile());

  const finishGoogleLogin = async (params: { idToken?: string; demoEmail?: string; demoDisplayName?: string }, providerLabel: "google" | "google_demo") => {
    setError("");
    setLoading(true);
    try {
      const res = await authService.loginWithGoogle(params);
      localStorage.setItem("auth_token", res.token);
      localStorage.setItem("refresh_token", res.refreshToken);

      const user = await loadSessionUser();

      setSucMessage(providerLabel === "google_demo" ? "Sesión de demostración iniciada." : "Sesión iniciada con Google.");
      setTimeout(() => {
        onSuccess(user);
        onClose();
      }, 900);
    } catch (err: any) {
      setError(err.response?.data?.error || "No se pudo iniciar sesión con Google.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleCredential = (idToken: string) => {
    finishGoogleLogin({ idToken }, "google");
  };

  const handleDemoAccount = (account: DemoAccount) => {
    finishGoogleLogin({ demoEmail: account.email, demoDisplayName: account.displayName }, "google_demo");
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError("Por favor ingresa tu correo y contraseña.");
      return;
    }
    setError("");
    setLoading(true);

    try {
      const res = await authService.login(email, password);
      localStorage.setItem("auth_token", res.token);
      localStorage.setItem("refresh_token", res.refreshToken);

      const user = await loadSessionUser();

      setSucMessage("Sesión iniciada.");
      setTimeout(() => {
        onSuccess(user);
        onClose();
      }, 900);
    } catch (err: any) {
      setError(err.response?.data?.error || "Credenciales inválidas. Intenta de nuevo.");
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async () => {
    if (!integritySigned) {
      setError("Es obligatorio firmar el compromiso de integridad comunitaria.");
      return;
    }
    if (!password || password.length < 6) {
      setError("La contraseña debe tener al menos 6 caracteres.");
      return;
    }
    setError("");
    setLoading(true);

    try {
      const res = await authService.register({
        email,
        password,
        displayName,
        userType,
        // El compromiso de integridad firmado en el registro es el acuerdo que exige el perfil de emprendedor.
        acceptAgreement: userType === "entrepreneur" ? integritySigned : undefined,
        church: church || undefined,
        pastorName: pastorName || undefined,
      });

      localStorage.setItem("auth_token", res.token);
      localStorage.setItem("refresh_token", res.refreshToken);

      const user = await loadSessionUser();

      setSucMessage("Tu cuenta quedó creada.");
      setTimeout(() => {
        onSuccess(user);
        onClose();
      }, 900);
    } catch (err: any) {
      setError(err.response?.data?.error || "Error al registrarte. Intenta de nuevo.");
    } finally {
      setLoading(false);
    }
  };

  const inputClass = "w-full bg-page rounded-xl border border-rule py-2.5 px-3.5 text-sm text-ink placeholder:text-ink-faint focus:outline-none focus:border-brand";
  const labelClass = "block text-[11px] text-ink-soft mb-1.5";

  return (
    <div
      className="fixed inset-0 bg-ink/50 flex items-center justify-center p-4 z-50 overflow-y-auto"
      id="auth-modal-overlay"
    >
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 14 }}
        transition={{ duration: 0.2 }}
        className="bg-surface w-full max-w-md relative rounded-3xl overflow-hidden shadow-xl"
        id="auth-modal-content"
      >
        <div className="border-b border-rule p-6 relative">
          <button
            onClick={onClose}
            className="absolute top-5 right-5 text-ink-soft hover:text-ink"
            id="close-auth-modal"
          >
            <X className="w-4.5 h-4.5" />
          </button>

          <h2 className="text-xl font-extrabold text-ink pr-8">
            {isLogin ? "Entrar al registro" : step === 1 ? "Crear una cuenta" : "Verificación de identidad"}
          </h2>
          <p className="text-[13px] text-ink-soft mt-1">
            {isLogin
              ? "Inicia sesión para ver los datos de contacto y apoyar a la comunidad."
              : step === 1
                ? "Registrarte toma menos de un minuto."
                : "Construimos una red basada en confianza."}
          </p>
        </div>

        <div className="p-6">
          {error && (
            <div className="mb-4 bg-danger-soft text-danger text-[13px] px-4 py-3 rounded-xl border border-danger/30 flex items-start gap-2" id="auth-error">
              <ShieldAlert className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {sucMessage && (
            <div className="mb-4 bg-good-soft text-good text-[13px] px-4 py-3 rounded-xl border border-good/30 flex items-start gap-2" id="auth-success">
              <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{sucMessage}</span>
            </div>
          )}

          {/* Sin Client ID, el botón abre cuentas de demostración, que el backend rechaza en producción:
              ahí la sección se oculta y queda solo correo y contraseña. */}
          {isLogin && (googleConfigured || import.meta.env.DEV) && (
            <div className="mb-5 space-y-3" id="google-auth-section">
              {googleConfigured ? (
                <div ref={googleButtonRef} className="flex justify-center" />
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setShowDemoPicker(!showDemoPicker)}
                    disabled={loading}
                    className="w-full rounded-xl border border-rule py-2.5 flex items-center justify-center gap-2.5 text-sm font-medium text-ink hover:bg-page transition-colors disabled:opacity-50"
                    id="google-demo-trigger"
                  >
                    <GoogleGlyph />
                    <span>Continuar con Google</span>
                  </button>
                  <p className="text-[11px] text-ink-faint text-center">
                    Google todavía no está conectado — esto abre cuentas de demostración.
                  </p>

                  {showDemoPicker && (
                    <div className="rounded-xl border border-rule divide-y divide-rule overflow-hidden" id="google-demo-picker">
                      {DEMO_ACCOUNTS.map((account) => (
                        <button
                          key={account.email}
                          type="button"
                          disabled={loading}
                          onClick={() => handleDemoAccount(account)}
                          className="w-full text-left px-3.5 py-2.5 text-[13px] hover:bg-page transition-colors flex items-center justify-between disabled:opacity-50"
                        >
                          <span>
                            <span className="block text-ink font-medium">{account.displayName}</span>
                            <span className="block text-ink-faint text-[11px]">{account.email}</span>
                          </span>
                          <span className="text-[11px] font-semibold text-ink-soft bg-page rounded-chip px-2 py-0.5">Demo</span>
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}

              <div className="flex items-center gap-3 pt-1">
                <span className="flex-1 h-px bg-rule" />
                <span className="text-[11px] text-ink-faint">o con tu correo</span>
                <span className="flex-1 h-px bg-rule" />
              </div>
            </div>
          )}

          {isLogin ? (
            <form onSubmit={handleLoginSubmit} className="space-y-4" id="login-form">
              <div>
                <label className={labelClass}>Correo electrónico</label>
                <input
                  type="email"
                  value={email}
                  required
                  placeholder="ejemplo@correo.com"
                  onChange={(e) => setEmail(e.target.value)}
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Contraseña</label>
                <input
                  type="password"
                  value={password}
                  required
                  placeholder="••••••••"
                  onChange={(e) => setPassword(e.target.value)}
                  className={inputClass}
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-brand hover:bg-brand-hover text-white rounded-xl font-medium py-3 text-sm transition-colors disabled:opacity-50"
                id="submit-login"
              >
                {loading ? "Ingresando..." : "Entrar"}
              </button>

              <p className="text-center text-[13px] text-ink-soft">
                ¿Todavía no tienes cuenta?{" "}
                <button
                  type="button"
                  onClick={() => { setIsLogin(false); setStep(1); setError(""); }}
                  className="text-brand hover:text-brand-hover font-medium underline underline-offset-2"
                >
                  Regístrate
                </button>
              </p>
            </form>
          ) : (
            <div key="register-multistep">
              {step === 1 ? (
                <form
                  onSubmit={(e) => { e.preventDefault(); setError(""); setStep(2); }}
                  className="space-y-4"
                >
                  <div>
                    <label className={labelClass}>Nombre completo</label>
                    <input
                      type="text"
                      value={displayName}
                      required
                      placeholder="Tu nombre y apellido"
                      onChange={(e) => setDisplayName(e.target.value)}
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Correo electrónico</label>
                    <input
                      type="email"
                      value={email}
                      required
                      placeholder="tu.correo@comunidad.com"
                      onChange={(e) => setEmail(e.target.value)}
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Contraseña</label>
                    <input
                      type="password"
                      value={password}
                      required
                      minLength={6}
                      placeholder="Mínimo 6 caracteres"
                      onChange={(e) => setPassword(e.target.value)}
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Tipo de perfil</label>
                    <div className="grid grid-cols-2 gap-3 mt-1">
                      <button
                        type="button"
                        onClick={() => setUserType("buyer")}
                        className={`rounded-xl border p-3 text-left transition-colors ${userType === "buyer" ? "border-brand bg-brand-soft" : "border-rule hover:bg-page"}`}
                      >
                        <span className="block text-sm font-medium text-ink">Comprador</span>
                        <span className="text-[11px] text-ink-soft">Quiero ver datos y contratar servicios.</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setUserType("entrepreneur")}
                        className={`rounded-xl border p-3 text-left transition-colors ${userType === "entrepreneur" ? "border-brand bg-brand-soft" : "border-rule hover:bg-page"}`}
                      >
                        <span className="block text-sm font-medium text-ink">Emprendimiento</span>
                        <span className="text-[11px] text-ink-soft">Quiero publicar mi negocio.</span>
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full bg-brand hover:bg-brand-hover text-white rounded-xl font-medium py-3 text-sm transition-colors"
                    id="submit-register-step-1"
                  >
                    Siguiente
                  </button>

                  <p className="text-center text-[13px] text-ink-soft">
                    ¿Ya tienes cuenta?{" "}
                    <button
                      type="button"
                      onClick={() => setIsLogin(true)}
                      className="text-brand hover:text-brand-hover font-medium underline underline-offset-2"
                    >
                      Inicia sesión
                    </button>
                  </p>
                </form>
              ) : (
                <div className="space-y-4">
                  <div className="bg-page p-3.5 rounded-xl border border-rule">
                    <h4 className="text-[13px] font-medium text-ink mb-1">Firma de honestidad</h4>
                    <p className="text-[12px] text-ink-soft leading-relaxed">
                      Este directorio protege sus datos de spam y fraude. Al registrarte te unes
                      al acuerdo de honestidad y trato justo con el resto de la comunidad.
                    </p>
                  </div>

                  <div className="space-y-3.5">
                    <div>
                      <label className={labelClass}>Iglesia o comunidad (opcional)</label>
                      <input
                        type="text"
                        placeholder="Nombre de tu congregación"
                        value={church}
                        onChange={(e) => setChurch(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Pastor o referencia (opcional)</label>
                      <input
                        type="text"
                        placeholder="Nombre de contacto"
                        value={pastorName}
                        onChange={(e) => setPastorName(e.target.value)}
                        className={inputClass}
                      />
                    </div>

                    <label className="flex items-start gap-2.5 pt-1 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={integritySigned}
                        onChange={(e) => setIntegritySigned(e.target.checked)}
                        className="mt-0.5 accent-brand"
                      />
                      <span className="text-[12px] text-ink-soft leading-relaxed">
                        Me comprometo a tratar con rectitud, transparencia en precios y respeto,
                        y certifico que la información que declaré es real.
                      </span>
                    </label>
                  </div>

                  <div className="flex gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="w-1/3 rounded-xl border border-rule text-ink font-medium py-2.5 text-[13px] hover:bg-page transition-colors"
                    >
                      Volver
                    </button>
                    <button
                      type="button"
                      onClick={handleRegister}
                      disabled={loading}
                      className="w-2/3 bg-brand hover:bg-brand-hover text-white rounded-xl font-medium py-2.5 text-[13px] transition-colors disabled:opacity-50"
                    >
                      {loading ? "Creando cuenta..." : "Crear cuenta"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
