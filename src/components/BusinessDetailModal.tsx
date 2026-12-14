import React, { useState } from "react";
import { Business, User, Review } from "../types";
import {
  X, MapPin, Phone, Mail, Star, Lock,
  Calendar, Send
} from "lucide-react";
import { motion } from "motion/react";
import ValueBadges from "./ValueBadges";
import { categoryColorVar } from "../lib/categoryColor";
import { moderationService } from "../services/moderation";

interface DetailModalProps {
  business: Business;
  currentUser: User | null;
  onClose: () => void;
  onTriggerAuth: () => void;
  onAddReview: (businessId: string, review: Review) => void;
  /** Tras suspenderlo, el negocio deja de verse: la app cierra el modal y recarga. */
  onSuspended?: () => void;
  /** Abre el formulario de pedido (specs/003). Sin sesión, la app pide entrar primero. */
  onRequestService?: () => void;
}

export default function BusinessDetailModal({
  business,
  currentUser,
  onClose,
  onTriggerAuth,
  onAddReview,
  onSuspended,
  onRequestService
}: DetailModalProps) {
  // Nadie se pide servicios a sí mismo (FR-008).
  const canRequest = !!onRequestService && (!currentUser || business.ownerId !== currentUser.id);
  const [activeTab, setActiveTab] = useState<"services" | "about" | "reviews">("services");

  const [authorName, setAuthorName] = useState(currentUser?.displayName || "");
  const [comment, setComment] = useState("");
  const [honestyRating, setHonestyRating] = useState(5);
  const [qualityRating, setQualityRating] = useState(5);
  const [punctualityRating, setPunctualityRating] = useState(5);
  const [kindnessRating, setKindnessRating] = useState(5);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewError, setReviewError] = useState("");
  const [reviewSuccess, setReviewSuccess] = useState("");

  const [suspending, setSuspending] = useState(false);
  const [suspendReason, setSuspendReason] = useState("");
  const [suspendBusy, setSuspendBusy] = useState(false);
  const [suspendError, setSuspendError] = useState("");
  const canSuspend = !!currentUser?.isModerator && business.ownerId !== currentUser.id;

  const handleSuspend = async () => {
    setSuspendBusy(true);
    setSuspendError("");
    try {
      await moderationService.suspend(business.id, suspendReason.trim());
      onSuspended?.();
    } catch (err: any) {
      setSuspendError(err?.response?.data?.error || "No se pudo suspender el negocio. Intenta de nuevo.");
      setSuspendBusy(false);
    }
  };

  const catColor = categoryColorVar(business.category);
  const reviewsList = business.reviews || [];
  const reviewsCount = business.reviewsCount ?? reviewsList.length;

  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim()) {
      setReviewError("Escribe un comentario para tu testimonio.");
      return;
    }
    setReviewError("");

    const totalOverall = (honestyRating + qualityRating + punctualityRating + kindnessRating) / 4;

    const newReview: Review = {
      id: "rev_" + Date.now().toString(),
      businessId: business.id,
      authorName: authorName || "Miembro de la comunidad",
      rating: Number(totalOverall.toFixed(1)),
      comment,
      date: new Date().toISOString().split("T")[0],
      honesty: honestyRating,
      quality: qualityRating,
      punctuality: punctualityRating,
      kindness: kindnessRating,
      verifiedClient: true
    };

    onAddReview(business.id, newReview);
    setReviewSuccess("Testimonio publicado.");
    setComment("");
    setTimeout(() => {
      setReviewSuccess("");
      setShowReviewForm(false);
    }, 1400);
  };

  const avgMetrics = React.useMemo(() => {
    if (reviewsList.length === 0) {
      return { honesty: 0, quality: 0, punctuality: 0, kindness: 0 };
    }
    const sums = reviewsList.reduce(
      (acc, r) => {
        acc.honesty += r.honesty;
        acc.quality += r.quality;
        acc.punctuality += r.punctuality;
        acc.kindness += r.kindness;
        return acc;
      },
      { honesty: 0, quality: 0, punctuality: 0, kindness: 0 }
    );
    const count = reviewsList.length;
    return {
      honesty: Number((sums.honesty / count).toFixed(1)),
      quality: Number((sums.quality / count).toFixed(1)),
      punctuality: Number((sums.punctuality / count).toFixed(1)),
      kindness: Number((sums.kindness / count).toFixed(1))
    };
  }, [reviewsList]);

  const tabs: { id: typeof activeTab; label: string }[] = [
    { id: "services", label: "Servicios" },
    { id: "about", label: "Historia" },
    { id: "reviews", label: `Testimonios (${reviewsCount})` },
  ];

  return (
    <div
      className="fixed inset-0 bg-ink/50 flex items-center justify-center p-4 z-40 overflow-y-auto"
      id={`business-detail-modal-${business.id}`}
    >
      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.28, ease: "easeOut" }}
        className="bg-surface w-full max-w-4xl relative my-8 rounded-3xl overflow-hidden shadow-xl flex flex-col max-h-[90vh]"
        id="detail-modal-card"
      >
        <div className="relative h-48 sm:h-56 shrink-0 bg-page">
          <img
            src={business.coverUrl || "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&q=80&w=1200"}
            alt={business.name}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-ink/70 via-ink/10 to-transparent" />

          <button
            onClick={onClose}
            className="absolute top-4 right-4 bg-white/90 hover:bg-white text-ink p-2 rounded-full shadow-sm transition-colors"
            id="close-detail-modal"
          >
            <X className="w-4.5 h-4.5" />
          </button>

          <span
            className="absolute top-4 left-4 inline-flex items-center gap-1.5 rounded-chip pl-1.5 pr-3 py-1 text-[11px] font-bold text-ink border"
            style={{
              background: `color-mix(in srgb, ${catColor} 16%, white)`,
              borderColor: `color-mix(in srgb, ${catColor} 40%, white)`,
            }}
          >
            <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: catColor }} />
            {business.category}
          </span>

          <div className="absolute bottom-4 left-5 right-5 text-white">
            <h1 className="text-2xl font-extrabold leading-tight drop-shadow-sm">
              {business.name}
            </h1>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] mt-1.5 text-white/90">
              <span className="flex items-center gap-1 font-semibold">
                <Star className="w-3.5 h-3.5 text-gold fill-gold" />
                {business.rating > 0 ? business.rating.toFixed(1) : "Sin puntuación aún"}
                <span className="font-normal text-white/70">({reviewsCount})</span>
              </span>
              <span className="flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5" />
                {business.zone}
              </span>
              <span>{business.ownerName}</span>
            </div>
          </div>
        </div>

        <div className="overflow-y-auto flex-1 p-6 grid grid-cols-1 lg:grid-cols-3 gap-8" id="detail-modal-body">
          <div className="lg:col-span-2 space-y-6">
            {business.slogan && (
              <p className="italic text-ink-soft text-sm -mt-1">&ldquo;{business.slogan}&rdquo;</p>
            )}

            <div className="flex gap-1.5 bg-page rounded-chip p-1 w-fit" id="tab-nav">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3.5 py-1.5 rounded-chip text-[13px] font-semibold transition-colors ${
                    activeTab === tab.id
                      ? "bg-surface text-ink shadow-sm"
                      : "text-ink-faint hover:text-ink-soft"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="min-h-56" id="tab-content-container">
              {activeTab === "services" && (
                <div className="space-y-3" id="services-tab-pane">
                  {business.services.length === 0 ? (
                    <p className="text-sm text-ink-faint italic">No hay servicios cargados todavía.</p>
                  ) : (
                    business.services.map((service, idx) => (
                      <div key={idx} className="bg-page rounded-2xl p-4 flex justify-between items-start gap-4">
                        <div className="min-w-0">
                          <h4 className="text-sm font-semibold text-ink">{service.name}</h4>
                          {service.description && (
                            <p className="text-[13px] text-ink-soft mt-0.5 leading-relaxed">
                              {service.description}
                            </p>
                          )}
                        </div>
                        {service.price && (
                          <span className="text-sm font-bold text-brand shrink-0">{service.price}</span>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}

              {activeTab === "about" && (
                <div className="space-y-4 text-sm text-ink-soft leading-relaxed" id="about-tab-pane">
                  <p className="whitespace-pre-line">{business.description}</p>
                  <div className="grid grid-cols-2 gap-4 pt-4 border-t border-rule text-[13px]">
                    <div>
                      <span className="block text-ink-faint">Responsable</span>
                      <span className="text-ink font-medium">{business.ownerName}</span>
                    </div>
                    <div>
                      <span className="block text-ink-faint">Zona</span>
                      <span className="text-ink font-medium">{business.zone}</span>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === "reviews" && (
                <div className="space-y-6" id="reviews-tab-pane">
                  <div className="flex justify-between items-center">
                    <p className="text-[13px] text-ink-soft">
                      Comparte tu experiencia después de contratar este servicio.
                    </p>
                    {currentUser && (
                      <button
                        onClick={() => setShowReviewForm(!showReviewForm)}
                        className="text-[13px] font-semibold text-brand hover:text-brand-hover shrink-0"
                        id="toggle-write-review"
                      >
                        {showReviewForm ? "Ocultar formulario" : "Escribir testimonio"}
                      </button>
                    )}
                  </div>

                  {showReviewForm && currentUser && (
                    <form onSubmit={handleReviewSubmit} className="bg-page rounded-2xl p-5 space-y-4" id="review-write-form-container">
                      {reviewError && <p className="text-[13px] text-danger">{reviewError}</p>}
                      {reviewSuccess && <p className="text-[13px] text-good">{reviewSuccess}</p>}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {[
                          { label: "Honestidad", value: honestyRating, set: setHonestyRating },
                          { label: "Calidad", value: qualityRating, set: setQualityRating },
                          { label: "Puntualidad", value: punctualityRating, set: setPunctualityRating },
                          { label: "Trato", value: kindnessRating, set: setKindnessRating },
                        ].map((m) => (
                          <div key={m.label}>
                            <div className="flex justify-between text-[12px] text-ink-soft mb-1">
                              <span>{m.label}</span>
                              <span className="font-semibold text-ink">{m.value} / 5</span>
                            </div>
                            <input
                              type="range" min="1" max="5" step="1"
                              value={m.value}
                              onChange={(e) => m.set(Number(e.target.value))}
                              className="w-full accent-brand"
                            />
                          </div>
                        ))}
                      </div>

                      <div>
                        <label className="block text-[12px] text-ink-soft mb-1">Tu nombre</label>
                        <input
                          type="text"
                          value={authorName}
                          onChange={(e) => setAuthorName(e.target.value)}
                          placeholder="Nombre visible"
                          className="w-full bg-surface rounded-xl border border-rule py-2 px-3 text-sm focus:outline-none focus:border-brand"
                        />
                      </div>

                      <div>
                        <label className="block text-[12px] text-ink-soft mb-1">Tu testimonio</label>
                        <textarea
                          rows={3}
                          value={comment}
                          onChange={(e) => setComment(e.target.value)}
                          placeholder="Cuenta cómo fue el trato, la calidad y el cumplimiento de precio."
                          className="w-full bg-surface rounded-xl border border-rule py-2 px-3 text-sm focus:outline-none focus:border-brand"
                        />
                      </div>

                      <div className="flex justify-end">
                        <button
                          type="submit"
                          className="bg-brand hover:bg-brand-hover text-white font-semibold text-[13px] rounded-xl px-4 py-2.5 flex items-center gap-1.5 transition-colors"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>Publicar testimonio</span>
                        </button>
                      </div>
                    </form>
                  )}

                  <div className="divide-y divide-rule" id="testimonials-list">
                    {reviewsList.length === 0 ? (
                      <p className="text-sm text-ink-faint italic py-6 text-center">
                        Todavía no hay testimonios. Si ya contrataste este servicio, sé el primero en dejar uno.
                      </p>
                    ) : (
                      reviewsList.map((r, i) => (
                        <div key={i} className="py-4 space-y-2">
                          <div className="flex justify-between items-start gap-3">
                            <div>
                              <span className="text-sm font-semibold text-ink">{r.authorName}</span>
                              {r.verifiedClient && (
                                <span className="ml-1.5 text-[10px] text-good font-medium">· cliente verificado</span>
                              )}
                              <span className="flex items-center gap-1 text-[11px] text-ink-faint mt-0.5">
                                <Calendar className="w-3 h-3" />
                                {r.date || r.createdAt?.split("T")[0]}
                              </span>
                            </div>
                            <span className="flex items-center gap-1 text-sm font-semibold text-ink shrink-0">
                              <Star className="w-3.5 h-3.5 text-gold fill-gold" />
                              {r.rating.toFixed(1)}
                            </span>
                          </div>

                          <p className="italic text-[15px] text-ink-soft leading-relaxed">
                            &ldquo;{r.comment}&rdquo;
                          </p>

                          <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-ink-faint pt-1">
                            <span>Honestidad {r.honesty}/5</span>
                            <span>Calidad {r.quality}/5</span>
                            <span>Puntualidad {r.punctuality}/5</span>
                            <span>Trato {r.kindness}/5</span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="space-y-6">
            {canRequest && (
              <div className="rounded-2xl p-4.5 text-white" style={{ background: `color-mix(in srgb, ${catColor} 55%, var(--color-ink))` }} id="request-service-box">
                <p className="text-[15px] font-extrabold leading-snug">¿Necesitas algo de {business.name}?</p>
                <p className="text-[12.5px] text-white/85 mt-1 leading-relaxed">
                  Cuéntale qué necesitas y para cuándo. Te responde aquí mismo.
                </p>
                <button
                  type="button"
                  onClick={onRequestService}
                  className="mt-3 w-full bg-white text-ink font-bold text-[13px] rounded-xl py-2.5 hover:bg-white/90 transition-colors"
                  id="request-service-trigger"
                >
                  Pedir un servicio
                </button>
              </div>
            )}

            {business.values.length > 0 && (
              <div>
                <h4 className="text-sm font-bold text-ink mb-2.5">Valores declarados</h4>
                <ValueBadges values={business.values} size="md" />
              </div>
            )}

            <div>
              <h4 className="text-sm font-bold text-ink mb-3">Puntuación por criterio</h4>
              <div className="space-y-3">
                {[
                  { label: "Honestidad", value: avgMetrics.honesty },
                  { label: "Calidad", value: avgMetrics.quality },
                  { label: "Puntualidad", value: avgMetrics.punctuality },
                  { label: "Trato", value: avgMetrics.kindness },
                ].map((m) => (
                  <div key={m.label}>
                    <div className="flex justify-between text-[12px] text-ink-soft mb-1">
                      <span>{m.label}</span>
                      <span className="text-ink font-semibold">{m.value || "—"}</span>
                    </div>
                    <div className="w-full bg-rule rounded-full h-1.5">
                      <div className="h-full rounded-full" style={{ width: `${(m.value / 5) * 100}%`, background: "var(--color-gold)" }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-page rounded-2xl p-4.5" id="contact-details-box">
              <h4 className="text-sm font-bold text-ink mb-3">Contacto</h4>

              {currentUser ? (
                <div className="space-y-3.5 text-sm" id="contacts-unlocked">
                  <div className="flex items-start gap-2.5">
                    <Phone className="w-4 h-4 text-ink-faint shrink-0 mt-0.5" />
                    <div>
                      <span className="block text-[11px] text-ink-faint">Teléfono</span>
                      <a href={`tel:${business.contactPhone}`} className="text-brand hover:text-brand-hover font-semibold">
                        {business.contactPhone}
                      </a>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <Send className="w-4 h-4 text-ink-faint shrink-0 mt-0.5" />
                    <div>
                      <span className="block text-[11px] text-ink-faint">WhatsApp</span>
                      <a
                        href={business.contactWhatsapp}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-brand hover:text-brand-hover font-semibold"
                      >
                        Enviar mensaje
                      </a>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <Mail className="w-4 h-4 text-ink-faint shrink-0 mt-0.5" />
                    <div>
                      <span className="block text-[11px] text-ink-faint">Correo</span>
                      <a href={`mailto:${business.contactEmail}`} className="text-brand hover:text-brand-hover font-semibold [overflow-wrap:anywhere]">
                        {/* Permite cortar la línea justo antes de la @, no a mitad del dominio. */}
                        {(business.contactEmail ?? "").replace(/@.*/, "")}<wbr />
                        {(business.contactEmail ?? "").replace(/^[^@]*/, "")}
                      </a>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <MapPin className="w-4 h-4 text-ink-faint shrink-0 mt-0.5" />
                    <div>
                      <span className="block text-[11px] text-ink-faint">Dirección</span>
                      <p className="text-ink leading-snug">{business.contactAddress}</p>
                    </div>
                  </div>

                  {business.contactWebsite && (
                    <div className="pt-1">
                      <a
                        href={business.contactWebsite}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-brand hover:text-brand-hover font-semibold text-[13px] underline underline-offset-2"
                      >
                        Visitar sitio web
                      </a>
                    </div>
                  )}
                </div>
              ) : (
                <div id="contacts-locked">
                  <div className="space-y-3.5 blur-[3px] select-none pointer-events-none opacity-60" aria-hidden="true">
                    <div className="flex items-center gap-2.5 text-sm">
                      <Phone className="w-4 h-4 text-ink-faint shrink-0" />
                      <span>+56 9 8XXX XXXX</span>
                    </div>
                    <div className="flex items-center gap-2.5 text-sm">
                      <Mail className="w-4 h-4 text-ink-faint shrink-0" />
                      <span>contacto@negocio.com</span>
                    </div>
                    <div className="flex items-center gap-2.5 text-sm">
                      <MapPin className="w-4 h-4 text-ink-faint shrink-0" />
                      <span>Av. Siempre Viva 742</span>
                    </div>
                  </div>

                  <div className="mt-4 pt-4 border-t border-rule flex flex-col items-start gap-2">
                    <span className="flex items-center gap-1.5 text-[13px] font-semibold text-ink">
                      <Lock className="w-3.5 h-3.5 text-brand" />
                      Contacto reservado
                    </span>
                    <p className="text-[12px] text-ink-soft leading-relaxed">
                      Inicia sesión para ver el teléfono, WhatsApp, correo y dirección de este
                      negocio.
                    </p>
                    <button
                      onClick={onTriggerAuth}
                      className="mt-1 bg-brand hover:bg-brand-hover text-white font-semibold text-[13px] rounded-xl py-2.5 px-4 transition-colors w-full"
                      id="unlock-trigger"
                    >
                      Entrar y ver los datos
                    </button>
                  </div>
                </div>
              )}
            </div>

            {canSuspend && (
              <div className="border-t border-rule pt-4" id="moderator-suspend">
                {suspending ? (
                  <div className="space-y-2.5">
                    <label htmlFor="suspend-reason" className="block text-[11px] text-ink-soft">
                      Motivo de la suspensión (el emprendedor lo verá)
                    </label>
                    <textarea
                      id="suspend-reason"
                      rows={3}
                      value={suspendReason}
                      onChange={(e) => setSuspendReason(e.target.value)}
                      placeholder="Ej: Denuncias reiteradas de cobros no acordados."
                      className="w-full bg-surface rounded-xl border border-rule py-2 px-3 text-sm text-ink placeholder:text-ink-faint focus:outline-none focus:border-brand leading-relaxed"
                    />
                    {suspendError && <p className="text-[12px] text-danger">{suspendError}</p>}
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={suspendBusy || !suspendReason.trim()}
                        onClick={handleSuspend}
                        className="bg-danger text-white rounded-xl font-medium text-[13px] py-2.5 px-4 transition-opacity disabled:opacity-50"
                        id="confirm-suspend"
                      >
                        Suspender con este motivo
                      </button>
                      <button
                        type="button"
                        onClick={() => { setSuspending(false); setSuspendError(""); }}
                        className="border rounded-xl border-rule text-ink font-medium text-[13px] py-2.5 px-4 hover:bg-page transition-colors"
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setSuspending(true)}
                    className="border rounded-xl border-rule text-ink font-medium text-[13px] py-2.5 px-4 hover:bg-page transition-colors w-full"
                    id="suspend-trigger"
                  >
                    Suspender negocio
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
