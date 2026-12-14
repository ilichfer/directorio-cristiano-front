import React, { useState } from "react";
import { User } from "../types";
import { X, ShieldAlert, CheckCircle2 } from "lucide-react";
import { motion } from "motion/react";
import { authService, profileToUser } from "../services/auth";
import ContactFields, { ContactValue, contactProblem } from "./ContactFields";

interface AuthModalProps {
  onClose: () => void;
  onSuccess: (user: User) => void;
}

export default function AuthModal({ onClose, onSuccess }: AuthModalProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [userType, setUserType] = useState<"buyer" | "entrepreneur">("buyer");
  // Datos para que las tiendas puedan responder sus pedidos (specs/003, FR-002).
  const [contact, setContact] = useState<ContactValue>({ phone: "", zone: "", address: "" });
  const [integritySigned, setIntegritySigned] = useState(false);
  const [error, setError] = useState("");
  const [sucMessage, setSucMessage] = useState("");

  // Tras cualquier inicio de sesión, el perfil (cliente, emprendedor, moderador) se lee del backend,
  // nunca se arma a mano: así "Mi negocio" y "Moderación" aparecen sin recargar.
  const loadSessionUser = async (): Promise<User> => profileToUser(await authService.getProfile());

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
    const contactError = contactProblem(contact);
    if (contactError) {
      setError(contactError);
      return;
    }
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
        phone: contact.phone.trim(),
        zone: contact.zone,
        address: contact.address.trim() || undefined,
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
            {isLogin ? "Entrar" : step === 1 ? "Crear una cuenta" : "Cómo te contactan"}
          </h2>
          <p className="text-[13px] text-ink-soft mt-1">
            {isLogin
              ? "Inicia sesión para ver los datos de contacto y apoyar a la comunidad."
              : step === 1
                ? "Registrarte toma menos de un minuto."
                : "Las tiendas usan estos datos para responder tus pedidos."}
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
                  <div className="space-y-3.5">
                    <ContactFields value={contact} onChange={setContact} />

                    <div className="bg-page p-3.5 rounded-xl border border-rule">
                      <h4 className="text-[13px] font-semibold text-ink mb-1">Acuerdo de honestidad</h4>
                      <p className="text-[12px] text-ink-soft leading-relaxed">
                        Al registrarte te unes al acuerdo de honestidad y trato justo con el resto
                        de la comunidad.
                      </p>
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
