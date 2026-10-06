import React, { useEffect, useState } from "react";
import { User, Review, BusinessStatus } from "../types";
import {
  FileText, Wand2, Trash2,
  CheckCircle, Save, Layout, ListCollapse, MessageSquare, Star, Heart,
  Shield, Check, Award, ShieldAlert
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import ValueBadges from "./ValueBadges";
import { businessService, BusinessRequest, OwnerBusinessResponse } from "../services/businesses";
import BusinessStatusBadge from "./BusinessStatusBadge";
import { geminiService } from "../services/gemini";

const CATEGORIES = [
  "Todos", "Servicios Profesionales", "Construcción y Hogar",
  "Educación y Mentoría", "Salud y Bienestar", "Alimentos y Repostería",
  "Tecnología y Diseño", "Artesanías y Confección"
];

const ZONES = [
  "Todas", "Zona Centro", "Zona Norte", "Zona Sur", "Zona Este", "Zona Oeste"
];

const TEMPLATE_PRESETS = [
  {
    id: "pan",
    title: "Pan de Vida",
    desc: "Panadería & Repostería",
    ownerName: "Patricia de la Fe",
    name: "Pan y Sazón de Vida",
    category: "Alimentos y Repostería",
    draft: "Hago pancito amasado calientito y empanadas de pino en mi casa todas las tardes. Trato de dar precios muy baratos para bendecir las mesas de nuestros hermanos de la congregación y vecinos en tiempos duros, y compro la harina integral que es más sanita.",
    aspiration: "Hechos 2:46 (Compartir el pan cotidiano con alegría y sencillez)",
    defaultValues: ["Comercio Justo", "Sabor Celestial", "Sencillez Humilde", "Saludable"]
  },
  {
    id: "plumb",
    title: "Gasfíter Bethel",
    desc: "Servicios del Hogar",
    ownerName: "Francisco Hermosilla",
    name: "Servicios Técnicos Bethel",
    category: "Construcción y Hogar",
    draft: "Sello filtraciones de cañerías, calderas de cobre, grifos y destapo caños tapados de cocina. Cobro lo que cuesta el repuesto de verdad y mi mano de obra sin engaños. Doy garantía por escrito de que si algo queda mal, vuelvo gratis.",
    aspiration: "Colosenses 3:23 (Hacer todo con rectitud de corazón)",
    defaultValues: ["Cero Mentiras", "Trabajo Limpio", "Puntualidad", "Atención Justa"]
  },
  {
    id: "sew",
    title: "Costurera Sara",
    desc: "Confección y Costura",
    ownerName: "Sara Ester Gómez",
    name: "Modas y Costuras Betania",
    category: "Servicios Profesionales",
    draft: "Hago arreglos de ropa, cambio de cierres para casacas y mochilas de colegio, y basta de pantalones. Trabajo con hilos finos a máquina de pedal clásica y rematadora. Me esfuerzo para que duren lo más posible.",
    aspiration: "Eclesiastés 9:10 (Hacer tu labor con toda dedicación y cariño)",
    defaultValues: ["Amor Fraternal", "Precio Justo", "Terminación Fina", "Durabilidad"]
  }
];

interface BusinessEditorProps {
  currentUser: User;
  /** Negocio a editar, o null para uno nuevo. */
  business: OwnerBusinessResponse | null;
  onSaved: (business: OwnerBusinessResponse, message: string) => void;
  onBack: () => void;
}

type EditableService = { id?: string; name: string; price?: string; description?: string };

const DATE_FORMAT = new Intl.DateTimeFormat("es-CL", { day: "numeric", month: "long", year: "numeric" });
const formatDate = (iso?: string | null) => (iso ? DATE_FORMAT.format(new Date(iso)) : "");

export default function BusinessEditor({
  currentUser,
  business,
  onSaved,
  onBack
}: BusinessEditorProps) {
  const status: BusinessStatus | null = business?.status ?? null;
  const isPublishedLike = status === "published" || status === "paused";
  const isSuspended = status === "suspended";

  // Tabs: "profile" | "services" | "ai" | "feedback"
  const [activeTab, setActiveTab] = useState<"profile" | "services" | "ai" | "feedback">("profile");

  // Si hay cambios en revisión, el formulario parte de ellos y no de la versión publicada: así una
  // nueva edición actualiza la misma solicitud en vez de descartarla sin aviso (FR-011).
  const pendingProposal = business?.pendingRequest?.type === "update" ? business.pendingRequest.proposed : null;
  const initial = business && pendingProposal
    ? {
        ...business,
        name: pendingProposal.name || business.name,
        slogan: pendingProposal.slogan ?? null,
        category: pendingProposal.category ?? business.category,
        zone: pendingProposal.zone ?? business.zone,
        description: pendingProposal.description ?? "",
        values: pendingProposal.values ?? [],
        contactPhone: pendingProposal.contactPhone ?? null,
        contactEmail: pendingProposal.contactEmail ?? null,
        contactAddress: pendingProposal.contactAddress ?? null,
        contactWebsite: pendingProposal.contactWebsite ?? null,
        services: (pendingProposal.services || []).map((s, i) => {
          const current = business.services.find((c) => c.id === s.id);
          return {
            id: s.id ?? "", name: s.name || "", description: s.description ?? "", sortOrder: i,
            price: current ? current.price : s.price ?? "",
          };
        }),
      }
    : business;

  // Form states for profile
  const [bName, setBName] = useState(initial?.name || `${currentUser.displayName} Emprendimiento`);
  const [bSlogan, setBSlogan] = useState(initial?.slogan || "");
  const [bCategory, setBCategory] = useState(initial?.category || CATEGORIES[1]);
  const [bZone, setBZone] = useState(initial?.zone || ZONES[1]);
  const [bDescription, setBDescription] = useState(initial?.description || "");
  const [bValues, setBValues] = useState<string[]>(initial ? initial.values || [] : ["Honestidad", "Excelencia", "Compromiso"]);
  const [newValueInput, setNewValueInput] = useState("");

  // Contact info
  const [bPhone, setBPhone] = useState(initial?.contactPhone || "");
  // El correo de la cuenta solo se sugiere en un negocio nuevo; en uno guardado se muestra lo que tiene.
  const [bEmail, setBEmail] = useState(initial ? initial.contactEmail || "" : currentUser.email);
  const [bAddress, setBAddress] = useState(initial?.contactAddress || "");
  const [bWebsite, setBWebsite] = useState(initial?.contactWebsite || "");

  // Services catalog (con id para que el backend distinga existentes de nuevos)
  const [bServices, setBServices] = useState<EditableService[]>(
    (initial?.services || []).map((s) => ({
      id: s.id || undefined, name: s.name, price: s.price ?? undefined, description: s.description || undefined,
    }))
  );
  const [newServiceName, setNewServiceName] = useState("");
  const [newServicePrice, setNewServicePrice] = useState("");
  const [newServiceDesc, setNewServiceDesc] = useState("");

  // Testimonios del negocio (se piden al backend: puede no estar publicado)
  const [reviews, setReviews] = useState<Review[] | null>(null);

  // AI Optimizer State
  const [aiRawDraft, setAiRawDraft] = useState(initial?.description || "");
  const [aiAspiration, setAiAspiration] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiLoadingProgress, setAiLoadingProgress] = useState("");
  const [aiOptimizedBackup, setAiOptimizedBackup] = useState<any | null>(null);
  const [aiTone, setAiTone] = useState<"compasion" | "excelencia" | "mayordomia">("compasion");

  // Status logs
  const [statusMsg, setStatusMsg] = useState("");
  const [statusErr, setStatusErr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (activeTab !== "feedback" || !business || reviews !== null) return;
    businessService.getReviews(business.id, 0, 50)
      .then((page) => setReviews(page.content.map((r) => ({
        id: r.id,
        businessId: r.businessId,
        userId: r.userId ?? undefined,
        authorName: r.authorName,
        rating: r.rating,
        comment: r.comment,
        createdAt: r.createdAt?.split("T")[0],
        honesty: r.honesty,
        quality: r.quality,
        punctuality: r.punctuality,
        kindness: r.kindness,
        verifiedClient: r.verifiedClient,
      } as Review))))
      .catch(() => setReviews([]));
  }, [activeTab, business, reviews]);

  // Add tag helper
  const handleAddValue = () => {
    if (newValueInput.trim() && !bValues.includes(newValueInput.trim())) {
      setBValues([...bValues, newValueInput.trim()]);
      setNewValueInput("");
    }
  };

  // Remove tag helper
  const handleRemoveValue = (indexToRemove: number) => {
    setBValues(bValues.filter((_, idx) => idx !== indexToRemove));
  };

  // Add service helper
  const handleAddService = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newServiceName.trim() || !newServicePrice.trim()) {
      setStatusErr("Ingresa nombre y cobro estimado para el servicio.");
      return;
    }
    setStatusErr("");
    setBServices([...bServices, {
      name: newServiceName.trim(),
      price: newServicePrice.trim(),
      description: newServiceDesc.trim() || undefined
    }]);
    setNewServiceName("");
    setNewServicePrice("");
    setNewServiceDesc("");
  };

  // Delete service helper
  const handleDeleteService = (indexToRemove: number) => {
    setBServices(bServices.filter((_, idx) => idx !== indexToRemove));
  };

  const errorMessage = (err: any, fallback: string) => {
    const data = err?.response?.data;
    if (data?.missing?.length) {
      return `${data.error} Falta: ${data.missing.join(", ")}.`;
    }
    return data?.error || fallback;
  };

  const buildRequest = (): BusinessRequest => {
    const phone = bPhone.trim();
    return {
      name: bName.trim(),
      category: bCategory,
      zone: bZone,
      description: bDescription.trim() || undefined,
      slogan: bSlogan.trim() || undefined,
      values: bValues,
      contactPhone: phone || undefined,
      contactWhatsapp: phone ? `https://wa.me/${phone.replace(/\s+/g, "").replace(/\+/g, "")}` : undefined,
      contactEmail: bEmail.trim() || undefined,
      contactWebsite: bWebsite.trim() || undefined,
      contactAddress: bAddress.trim() || undefined,
      services: bServices,
    };
  };

  /** Mensaje según lo que hizo el backend con el guardado (contracts/owner-businesses.md). */
  const describeSave = (saved: OwnerBusinessResponse): string => {
    if (saved.status === "draft") return "Borrador guardado. Cuando esté listo, envíalo a revisión.";
    if (saved.status === "in_review") return "Cambios guardados en tu envío; sigue en revisión.";
    const applied = saved.appliedImmediately.length
      ? ` Se publicaron al instante: ${saved.appliedImmediately.join("; ")}.`
      : "";
    if (saved.pendingRequest) {
      return `Tus cambios quedaron en revisión. Mientras tanto se muestra la versión anterior.${applied}`;
    }
    return applied ? applied.trim() : "No había cambios para enviar.";
  };

  // Guardar: crea un borrador, o guarda según el estado del negocio.
  const handleSaveAll = async () => {
    if (!bName.trim()) {
      setStatusErr("Ponle un nombre a tu negocio para guardarlo.");
      return;
    }
    setStatusErr("");
    setBusy(true);
    try {
      const saved = business
        ? await businessService.update(business.id, buildRequest())
        : await businessService.create(buildRequest());
      onSaved(saved, describeSave(saved));
    } catch (err: any) {
      setStatusErr(errorMessage(err, "No se pudo guardar el negocio. Intenta de nuevo."));
    } finally {
      setBusy(false);
    }
  };

  // Enviar un borrador a revisión: primero guarda lo que está en el formulario.
  const handleSubmitForReview = async () => {
    if (!business) return;
    setStatusErr("");
    setBusy(true);
    try {
      await businessService.update(business.id, buildRequest());
      const submitted = await businessService.submit(business.id);
      onSaved(submitted, "Tu negocio quedó en revisión. Te avisaremos cuando un moderador lo apruebe.");
    } catch (err: any) {
      setStatusErr(errorMessage(err, "No se pudo enviar a revisión. Intenta de nuevo."));
    } finally {
      setBusy(false);
    }
  };

  const runAction = async (action: () => Promise<OwnerBusinessResponse>, message: string) => {
    if (!business) return;
    setStatusErr("");
    setBusy(true);
    try {
      onSaved(await action(), message);
    } catch (err: any) {
      setStatusErr(errorMessage(err, "No se pudo completar la acción. Intenta de nuevo."));
    } finally {
      setBusy(false);
    }
  };

  /** Carga en el formulario los cambios que el moderador rechazó, para corregirlos y reenviarlos. */
  const loadRejectedChanges = () => {
    const proposed = business?.lastRejection?.proposed;
    if (!proposed) return;
    if (proposed.name) setBName(proposed.name);
    setBSlogan(proposed.slogan || "");
    if (proposed.category) setBCategory(proposed.category);
    if (proposed.zone) setBZone(proposed.zone);
    setBDescription(proposed.description || "");
    setBValues(proposed.values || []);
    setBPhone(proposed.contactPhone || "");
    setBEmail(proposed.contactEmail || "");
    setBAddress(proposed.contactAddress || "");
    setBWebsite(proposed.contactWebsite || "");
    if (proposed.services) {
      const current = new Map(bServices.filter((s) => s.id).map((s) => [s.id, s]));
      setBServices(proposed.services.map((s) => ({
        id: s.id ?? undefined,
        name: s.name || "",
        price: s.id ? current.get(s.id)?.price : s.price ?? undefined,
        description: s.description ?? undefined,
      })));
    }
    setStatusMsg("Cargamos los cambios rechazados. Corrígelos y vuelve a enviarlos.");
    setTimeout(() => setStatusMsg(""), 3000);
  };

  const triggerGeminiAiOptimizer = async (customDraft?: string, customAspiration?: string, customTone?: "compasion" | "excelencia" | "mayordomia") => {
    const draftToUse = customDraft !== undefined ? customDraft : aiRawDraft;
    const aspirationToUse = customAspiration !== undefined ? customAspiration : aiAspiration;
    const toneToUse = customTone !== undefined ? customTone : aiTone;

    if (!draftToUse.trim()) {
      setStatusErr("Escribe una breve reseña de lo que haces para que la IA la optimice.");
      return;
    }
    setStatusErr("");
    setAiLoading(true);
    setAiOptimizedBackup(null);

    const progressPhases = [
      "Leyendo tu borrador...",
      "Afinando tono y claridad...",
      "Puliendo la redacción final...",
    ];

    let phase = 0;
    setAiLoadingProgress(progressPhases[0]);
    const timer = setInterval(() => {
      if (phase < progressPhases.length - 1) {
        phase++;
        setAiLoadingProgress(progressPhases[phase]);
      }
    }, 1500);

    const toneDescriptor =
      toneToUse === "compasion" ? "Compasión, Calidez Humana y Empatía Fraternal profunda" :
      toneToUse === "excelencia" ? "Excelencia Técnica, Rigor y Máxima Calidad posible" :
      "Mayordomía Humilde, Comercio Justo y Trato Sin Engaños";

    const enhancedAspiration = `${aspirationToUse ? aspirationToUse + " - " : ""}Sintonizar redacción estrictamente bajo el prisma de fe: ${toneDescriptor}`;

    try {
      const data = await geminiService.optimize({
        name: bName,
        category: bCategory,
        rawDescription: draftToUse,
        coreValues: bValues,
        bibleAspiration: enhancedAspiration
      });
      clearInterval(timer);
      setAiOptimizedBackup(data);
    } catch (err: any) {
      clearInterval(timer);
      console.error(err);
      setStatusErr("No se pudo conectar con el optimizador de IA en este momento.");
    } finally {
      setAiLoading(false);
    }
  };

  const handleLoadTemplate = (tpl: any) => {
    setAiRawDraft(tpl.draft);
    setAiAspiration(tpl.aspiration);
    setBName(tpl.name);
    setBCategory(tpl.category);
    setBValues(tpl.defaultValues);
    setStatusMsg(`Ejemplo de "${tpl.title}" cargado. Edítalo o úsalo tal cual.`);
    setTimeout(() => setStatusMsg(""), 2500);
  };

  const applyAiOptimization = () => {
    if (!aiOptimizedBackup) return;
    setBDescription(aiOptimizedBackup.optimizedDescription);
    setBSlogan(aiOptimizedBackup.recommendedSlogan);
    setBValues(aiOptimizedBackup.generatedTags);
    setStatusMsg("Optimización aplicada al perfil.");
    setTimeout(() => setStatusMsg(""), 2000);
    setActiveTab("profile");
  };

  const inputClass = "w-full bg-surface rounded-xl border border-rule py-2 px-3 text-sm text-ink placeholder:text-ink-faint focus:outline-none focus:border-brand";
  const labelClass = "block text-[11px] text-ink-soft mb-1.5";

  const secondaryButton = "border rounded-xl border-rule text-ink font-medium text-[13px] py-2.5 px-4 hover:bg-page transition-colors disabled:opacity-50";
  const primaryButton = "bg-brand hover:bg-brand-hover text-white rounded-xl font-medium text-[13px] py-2.5 px-4 flex items-center gap-1.5 transition-colors disabled:opacity-50";

  const saveLabel = !business || status === "draft"
    ? "Guardar borrador"
    : status === "in_review"
      ? "Guardar cambios"
      : "Enviar cambios a revisión";

  return (
    <div className="pb-16 pt-6 px-5 md:px-8 max-w-5xl mx-auto" id="dashboard-container">
      <button type="button" onClick={onBack} className="text-[13px] text-ink-soft hover:text-ink underline underline-offset-2 mb-4" id="editor-back">
        Volver a mis negocios
      </button>

      <div className="border-b border-rule pb-5 mb-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-ink-faint">{business ? "Tu negocio" : "Negocio nuevo"}</span>
            {status && <BusinessStatusBadge status={status} />}
          </div>
          <h1 className="text-xl font-extrabold text-ink mt-0.5">{business ? business.name : "Publica tu negocio"}</h1>
          <p className="text-[13px] text-ink-soft mt-0.5">
            {!business || status === "draft"
              ? "Guárdalo como borrador las veces que quieras. Un moderador lo revisa antes de publicarlo."
              : isPublishedLike
                ? "Los precios se actualizan al instante; los demás cambios pasan por revisión."
                : status === "in_review"
                  ? "Un moderador está revisando tu negocio."
                  : "Este negocio está suspendido."}
          </p>
        </div>

        {!isSuspended && (
          <div className="flex flex-wrap gap-2 shrink-0" id="editor-actions">
            <button type="button" onClick={handleSaveAll} disabled={busy} className={status === "draft" ? secondaryButton : primaryButton} id="editor-save">
              {status !== "draft" && <Save className="w-3.5 h-3.5" />}
              <span>{saveLabel}</span>
            </button>
            {status === "draft" && (
              <button type="button" onClick={handleSubmitForReview} disabled={busy} className={primaryButton} id="editor-submit">
                <span>Enviar a revisión</span>
              </button>
            )}
            {status === "published" && (
              <button type="button" onClick={() => runAction(() => businessService.pause(business!.id), "Tu negocio quedó pausado y no se muestra en el directorio.")} disabled={busy} className={secondaryButton} id="editor-pause">
                Pausar negocio
              </button>
            )}
            {status === "paused" && (
              <button type="button" onClick={() => runAction(() => businessService.resume(business!.id), "Tu negocio volvió a mostrarse en el directorio.")} disabled={busy} className={secondaryButton} id="editor-resume">
                Reanudar
              </button>
            )}
          </div>
        )}
      </div>

      {business?.pendingRequest && (
        <div className="mb-5 bg-gold-soft text-ink rounded-xl border border-gold/40 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[13px]" id="editor-pending-notice">
          <span>
            {business.pendingRequest.type === "new_business"
              ? `En revisión desde el ${formatDate(business.pendingRequest.submittedAt)}.`
              : `Cambios en revisión desde el ${formatDate(business.pendingRequest.submittedAt)}. Mientras tanto se muestra la versión anterior; aquí ves tus cambios pendientes.`}
          </span>
          <button
            type="button"
            disabled={busy}
            onClick={() => runAction(() => businessService.cancelChangeRequest(business.id),
              business.pendingRequest?.type === "new_business"
                ? "Cancelaste el envío; tu negocio volvió a borrador."
                : "Cancelaste los cambios; se mantiene la versión publicada.")}
            className="text-[13px] font-semibold underline underline-offset-2 shrink-0 disabled:opacity-50"
            id="editor-cancel-request"
          >
            {business.pendingRequest.type === "new_business" ? "Cancelar envío" : "Cancelar cambios"}
          </button>
        </div>
      )}

      {business?.lastRejection && (
        <div className="mb-5 bg-danger-soft text-ink rounded-xl border border-danger/30 px-4 py-3 text-[13px] space-y-1.5" id="editor-rejection-notice">
          <p>
            <span className="font-semibold text-danger">Un moderador no aprobó tu solicitud</span>
            {" "}({formatDate(business.lastRejection.reviewedAt)}). Motivo: {business.lastRejection.reason}
          </p>
          {isPublishedLike && (
            <button type="button" onClick={loadRejectedChanges} className="text-[13px] font-semibold underline underline-offset-2" id="editor-load-rejected">
              Cargar mis cambios rechazados
            </button>
          )}
        </div>
      )}

      {isSuspended && (
        <div className="mb-5 bg-danger-soft text-ink rounded-xl border border-danger/30 px-4 py-3 text-[13px]" id="editor-suspended-notice">
          <span className="font-semibold text-danger">Suspendido:</span> {business?.suspensionReason}
          {" "}Mientras esté suspendido no se puede editar.
        </div>
      )}

      {statusMsg && (
        <div className="mb-5 bg-good-soft text-good rounded-xl border border-good/30 px-4 py-3 flex items-center gap-2.5 text-[13px]">
          <CheckCircle className="w-4 h-4 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      {statusErr && (
        <div className="mb-5 bg-danger-soft text-danger rounded-xl border border-danger/30 px-4 py-3 flex items-center gap-2.5 text-[13px]" id="editor-error">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>{statusErr}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
        <div className="flex md:flex-col gap-1 md:gap-0.5 overflow-x-auto md:overflow-visible" id="dashboard-nav">
          {([
            { id: "profile" as const, icon: Layout, label: "Perfil y contacto" },
            { id: "services" as const, icon: ListCollapse, label: `Catálogo (${bServices.length})` },
            { id: "ai" as const, icon: Wand2, label: "Optimizador con IA" },
            { id: "feedback" as const, icon: MessageSquare, label: business ? `Testimonios (${business.reviewsCount})` : "Testimonios" },
          ]).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`text-left py-2 px-3 rounded-xl text-[13px] font-semibold flex items-center gap-2 whitespace-nowrap transition-colors ${
                activeTab === tab.id ? "bg-brand-soft text-brand" : "text-ink-soft hover:bg-page hover:text-ink"
              }`}
            >
              <tab.icon className="w-3.5 h-3.5 shrink-0" />
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        <fieldset disabled={isSuspended || busy} className={`md:col-span-3 min-w-0 ${isSuspended ? "opacity-60" : ""}`}>
          <AnimatePresence mode="wait">
            {activeTab === "profile" && (
              <motion.div
                key="profile-pane"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
                className="space-y-6 bg-surface rounded-2xl border border-rule p-6"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className={labelClass}>Nombre del negocio</label>
                    <input type="text" value={bName} onChange={(e) => setBName(e.target.value)} placeholder="Ej: Pinturas Sinaí" className={inputClass} />
                  </div>
                  <div>
                    <label className={labelClass}>Eslogan</label>
                    <input type="text" value={bSlogan} onChange={(e) => setBSlogan(e.target.value)} placeholder="Ej: Honestidad en cada rincón" className={inputClass} />
                  </div>
                  <div>
                    <label className={labelClass}>Rubro</label>
                    <select value={bCategory} onChange={(e) => setBCategory(e.target.value)} className={inputClass}>
                      {CATEGORIES.filter(c => c !== "Todos").map((cat, idx) => (
                        <option key={idx} value={cat}>{cat}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={labelClass}>Zona</label>
                    <select value={bZone} onChange={(e) => setBZone(e.target.value)} className={inputClass}>
                      {ZONES.filter(z => z !== "Todas").map((zone, idx) => (
                        <option key={idx} value={zone}>{zone}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <label className={labelClass}>Historia y descripción</label>
                    {bDescription.length < 50 && (
                      <button type="button" onClick={() => setActiveTab("ai")} className="text-[11px] text-brand hover:text-brand-hover underline underline-offset-2">
                        Optimizar con IA
                      </button>
                    )}
                  </div>
                  <textarea
                    rows={4}
                    value={bDescription}
                    onChange={(e) => setBDescription(e.target.value)}
                    placeholder="Describe tu emprendimiento, cómo comenzó y cómo sirves a la comunidad..."
                    className={`${inputClass} leading-relaxed`}
                  />
                </div>

                <div className="border border-rule p-4 space-y-3">
                  <div>
                    <h4 className="text-[13px] font-medium text-ink">Valores clave ({bValues.length})</h4>
                    <p className="text-[11px] text-ink-soft">Palabras sobre tus compromisos (ej: Comercio Justo, Puntualidad).</p>
                  </div>

                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Ej: Puntualidad"
                      value={newValueInput}
                      onChange={(e) => setNewValueInput(e.target.value)}
                      className={`${inputClass} flex-1`}
                      onKeyDown={(e) => e.key === "Enter" && handleAddValue()}
                    />
                    <button type="button" onClick={handleAddValue} className="border rounded-xl border-rule text-ink text-[13px] font-medium px-4 hover:bg-page transition-colors">
                      Agregar
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {bValues.map((val, idx) => (
                      <span key={idx} className="inline-flex items-center border border-rule text-[12px] text-ink px-2 py-1">
                        <span>{val}</span>
                        <button type="button" onClick={() => handleRemoveValue(idx)} className="ml-1.5 text-ink-faint hover:text-danger">
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                </div>

                <div className="border-t border-rule pt-5 space-y-4">
                  <h3 className="text-sm font-bold text-ink">Contacto (reservado hasta que el visitante inicie sesión)</h3>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className={labelClass}>Teléfono / WhatsApp</label>
                      <input type="text" value={bPhone} onChange={(e) => setBPhone(e.target.value)} placeholder="+56 9 XXXXXXXX" className={inputClass} />
                    </div>
                    <div>
                      <label className={labelClass}>Correo de contacto</label>
                      <input type="email" value={bEmail} onChange={(e) => setBEmail(e.target.value)} placeholder="contacto@empresa.com" className={inputClass} />
                    </div>
                    <div>
                      <label className={labelClass}>Dirección</label>
                      <input type="text" value={bAddress} onChange={(e) => setBAddress(e.target.value)} placeholder="Ej: Calle Los Claveles 345" className={inputClass} />
                    </div>
                    <div>
                      <label className={labelClass}>Sitio web (opcional)</label>
                      <input type="text" value={bWebsite} onChange={(e) => setBWebsite(e.target.value)} placeholder="https://tupagina.com" className={inputClass} />
                    </div>
                  </div>
                </div>

                {!isSuspended && (
                  <div className="pt-3 border-t border-rule flex justify-end">
                    <button type="button" onClick={handleSaveAll} className="bg-brand hover:bg-brand-hover text-white rounded-xl font-medium text-[13px] py-2.5 px-5 flex items-center gap-1.5 transition-colors">
                      <Save className="w-3.5 h-3.5" />
                      <span>{saveLabel}</span>
                    </button>
                  </div>
                )}
              </motion.div>
            )}

            {activeTab === "services" && (
              <motion.div
                key="services-pane"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
                className="space-y-6 bg-surface rounded-2xl border border-rule p-6"
              >
                <p className="text-[13px] text-ink-soft">
                  Declara con claridad el cobro aproximado y qué incluye cada servicio.
                </p>

                <form onSubmit={handleAddService} className="border border-rule p-4.5 space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    <div>
                      <label className={labelClass}>Nombre del servicio o producto</label>
                      <input type="text" required value={newServiceName} onChange={(e) => setNewServiceName(e.target.value)} placeholder="Ej: Destape de cañería" className={inputClass} />
                    </div>
                    <div>
                      <label className={labelClass}>Monto estimado</label>
                      <input type="text" required value={newServicePrice} onChange={(e) => setNewServicePrice(e.target.value)} placeholder="Ej: $18.000 / Cotización" className={inputClass} />
                    </div>
                  </div>

                  <div>
                    <label className={labelClass}>Detalle (opcional)</label>
                    <textarea rows={2} value={newServiceDesc} onChange={(e) => setNewServiceDesc(e.target.value)} placeholder="Qué incluye la tarifa, materiales, etc." className={`${inputClass} leading-relaxed`} />
                  </div>

                  <div className="flex justify-end">
                    <button type="submit" className="border rounded-xl border-rule text-ink text-[13px] font-medium px-4 py-2 hover:bg-page transition-colors">
                      Añadir al catálogo
                    </button>
                  </div>
                </form>

                <div>
                  <h3 className="text-[13px] font-medium text-ink-soft mb-2">Ítems actuales ({bServices.length})</h3>
                  {bServices.length === 0 ? (
                    <p className="text-[13px] text-ink-faint italic py-6 text-center border border-dashed border-rule">
                      Todavía no hay servicios publicados. Complétalos arriba.
                    </p>
                  ) : (
                    <div className="divide-y divide-rule border-t border-b border-rule">
                      {bServices.map((serv, idx) => (
                        <div key={idx} className="py-3.5 flex justify-between items-start gap-3">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-medium text-ink">{serv.name}</span>
                              <span className="text-[12px] text-ink-soft">{serv.price}</span>
                            </div>
                            {serv.description && <p className="text-[12px] text-ink-soft mt-0.5">{serv.description}</p>}
                          </div>
                          <button type="button" onClick={() => handleDeleteService(idx)} className="text-ink-faint hover:text-danger p-1 shrink-0">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            {activeTab === "ai" && (
              <motion.div
                key="ai-pane"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
                className="space-y-6 bg-surface rounded-2xl border border-rule p-6"
              >
                <div>
                  <h2 className="text-lg font-extrabold text-ink flex items-center gap-2">
                    <Wand2 className="w-4 h-4 text-ink-soft" />
                    Optimizador de perfil con IA
                  </h2>
                  <p className="text-[13px] text-ink-soft mt-0.5">
                    Convierte tu borrador en una descripción clara, manteniendo tu historia real.
                  </p>
                </div>

                <div className="border border-rule p-4">
                  <span className="text-[11px] text-ink-soft block mb-2">¿No sabes qué escribir? Carga un borrador de ejemplo:</span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {TEMPLATE_PRESETS.map((tpl) => (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => handleLoadTemplate(tpl)}
                        className="text-left p-3 border border-rule hover:border-ink transition-colors flex flex-col justify-between"
                      >
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="text-[13px] font-medium text-ink">{tpl.title}</span>
                          </div>
                          <p className="text-[11px] text-ink-faint mt-0.5">{tpl.desc}</p>
                          <p className="text-[12px] text-ink-soft line-clamp-2 mt-1.5 italic">&ldquo;{tpl.draft}&rdquo;</p>
                        </div>
                        <span className="text-[11px] font-semibold text-brand block text-right mt-2">
                          Usar este borrador
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                  <div className="lg:col-span-5 space-y-4 border border-rule p-4">
                    <span className="text-[13px] font-medium text-ink">1. Borrador original</span>

                    <div className="space-y-4">
                      <div>
                        <label className={labelClass}>Nombre del emprendimiento</label>
                        <input type="text" value={bName} onChange={(e) => setBName(e.target.value)} placeholder="Nombre comercial" className={inputClass} />
                      </div>

                      <div>
                        <label className={labelClass}>Rubro</label>
                        <select value={bCategory} onChange={(e) => setBCategory(e.target.value)} className={inputClass}>
                          {CATEGORIES.map((cat) => (
                            <option key={cat} value={cat}>{cat}</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <div className="flex justify-between mb-1.5">
                          <label className={labelClass}>Tu historia o borrador</label>
                          <span className="text-[11px] text-ink-faint">{aiRawDraft.length} caracteres</span>
                        </div>
                        <textarea
                          rows={4}
                          value={aiRawDraft}
                          onChange={(e) => setAiRawDraft(e.target.value)}
                          placeholder="Cuéntanos a qué te dedicas, cómo nació tu negocio y cómo sirves a la comunidad..."
                          className={`${inputClass} leading-relaxed`}
                        />
                      </div>

                      <div>
                        <label className={labelClass}>Cita bíblica o valores clave (opcional)</label>
                        <input
                          type="text"
                          value={aiAspiration}
                          onChange={(e) => setAiAspiration(e.target.value)}
                          placeholder="Ej: Mateo 5:16, o 'Mayordomía Honrada'"
                          className={inputClass}
                        />
                      </div>

                      <div className="space-y-2">
                        <label className={labelClass}>Tono del perfil</label>
                        <div className="grid grid-cols-3 gap-2">
                          {([
                            { id: "compasion" as const, icon: Heart, label: "Compasión" },
                            { id: "excelencia" as const, icon: Award, label: "Excelencia" },
                            { id: "mayordomia" as const, icon: Shield, label: "Mayordomía" },
                          ]).map((t) => (
                            <button
                              key={t.id}
                              type="button"
                              onClick={() => setAiTone(t.id)}
                              className={`p-2.5 border text-center flex flex-col items-center gap-1 transition-colors ${
                                aiTone === t.id ? "border-brand bg-brand-soft" : "border-rule hover:bg-page"
                              }`}
                            >
                              <t.icon className="w-3.5 h-3.5 text-ink-soft" />
                              <span className="text-[11px] text-ink-soft">{t.label}</span>
                            </button>
                          ))}
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={aiLoading}
                        onClick={() => triggerGeminiAiOptimizer()}
                        className="w-full bg-brand hover:bg-brand-hover text-white rounded-xl font-medium text-[13px] py-3 flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                      >
                        <Wand2 className="w-4 h-4" />
                        <span>{aiLoading ? "Redactando..." : "Optimizar con IA"}</span>
                      </button>
                    </div>
                  </div>

                  <div className="lg:col-span-7 min-h-[380px]">
                    <AnimatePresence mode="wait">
                      {aiLoading && (
                        <motion.div
                          key="loading-screen"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          className="border border-rule p-8 flex flex-col items-center justify-center text-center gap-4 h-full min-h-[380px]"
                        >
                          <div className="relative flex items-center justify-center w-10 h-10">
                            <div className="absolute inset-0 rounded-full border-2 border-rule border-t-ink animate-spin" />
                          </div>
                          <p className="text-[13px] text-ink">{aiLoadingProgress}</p>
                        </motion.div>
                      )}

                      {!aiLoading && !aiOptimizedBackup && (
                        <motion.div
                          key="empty-screen"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          className="border border-dashed border-rule p-8 flex flex-col items-center justify-center text-center gap-4 h-full min-h-[380px]"
                        >
                          <div>
                            <h3 className="text-base font-bold text-ink mb-1.5">Listo para optimizar</h3>
                            <p className="text-[13px] text-ink-soft leading-relaxed max-w-sm">
                              Escribe tu historia o elige uno de los ejemplos de arriba, luego
                              presiona &ldquo;Optimizar con IA&rdquo;.
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              handleLoadTemplate(TEMPLATE_PRESETS[0]);
                              setTimeout(() => {
                                triggerGeminiAiOptimizer(TEMPLATE_PRESETS[0].draft, TEMPLATE_PRESETS[0].aspiration, "compasion");
                              }, 100);
                            }}
                            className="text-[13px] font-medium text-brand hover:text-brand-hover underline underline-offset-2"
                          >
                            Probar con el ejemplo &ldquo;Pan de Vida&rdquo;
                          </button>
                        </motion.div>
                      )}

                      {!aiLoading && aiOptimizedBackup && (
                        <motion.div
                          key="result-screen"
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="border border-rule p-5 space-y-5"
                          id="ai-optimizer-results"
                        >
                          <div className="flex items-center justify-between border-b border-rule pb-3">
                            <span className="text-[13px] font-medium text-ink">2. Propuesta generada</span>
                            <span className="text-[11px] text-good flex items-center gap-1">
                              <Check className="w-3 h-3" /> Lista
                            </span>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="p-3.5 border border-rule">
                              <span className="text-[11px] text-ink-faint block mb-1">Borrador original</span>
                              <p className="text-[13px] text-ink-soft italic line-clamp-6">
                                &ldquo;{aiRawDraft}&rdquo;
                              </p>
                            </div>

                            <div className="p-3.5 border border-ink">
                              <span className="text-[11px] text-ink-faint block mb-1">Redacción optimizada</span>
                              <p className="text-[13px] text-ink leading-relaxed whitespace-pre-line">
                                {aiOptimizedBackup.optimizedDescription}
                              </p>
                            </div>
                          </div>

                          <div className="space-y-3 border-t border-rule pt-4">
                            {aiOptimizedBackup.recommendedSlogan && (
                              <div className="flex items-start gap-2">
                                <span className="text-[11px] text-ink-faint shrink-0 mt-0.5">Eslogan:</span>
                                <p className="text-[13px] italic text-ink">&ldquo;{aiOptimizedBackup.recommendedSlogan}&rdquo;</p>
                              </div>
                            )}

                            {aiOptimizedBackup.biblicalConnectionQuote && (
                              <div className="flex items-start gap-2.5">
                                <FileText className="w-3.5 h-3.5 text-ink-faint shrink-0 mt-0.5" />
                                <p className="text-[12px] text-ink-soft italic leading-relaxed">
                                  &ldquo;{aiOptimizedBackup.biblicalConnectionQuote}&rdquo;
                                </p>
                              </div>
                            )}

                            {aiOptimizedBackup.generatedTags && (
                              <div className="flex items-start gap-2 border-t border-rule pt-2.5">
                                <span className="text-[11px] text-ink-faint shrink-0 mt-1">Etiquetas:</span>
                                <div className="flex flex-wrap gap-1">
                                  {aiOptimizedBackup.generatedTags.map((tag: string, index: number) => (
                                    <span key={index} className="border border-rule text-[11px] text-ink-soft px-1.5 py-0.5">
                                      {tag}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>

                          <div className="pt-3 border-t border-rule flex items-center justify-between gap-3">
                            <button
                              type="button"
                              onClick={() => {
                                setAiOptimizedBackup(null);
                                setStatusMsg("Versión descartada.");
                                setTimeout(() => setStatusMsg(""), 2000);
                              }}
                              className="text-[13px] text-ink-soft hover:text-ink underline underline-offset-2"
                            >
                              Descartar
                            </button>

                            <button
                              type="button"
                              onClick={applyAiOptimization}
                              className="bg-brand hover:bg-brand-hover text-white rounded-xl font-medium text-[13px] py-2.5 px-4 flex items-center gap-1.5 transition-colors"
                            >
                              <CheckCircle className="w-3.5 h-3.5" />
                              <span>Aplicar al perfil</span>
                            </button>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === "feedback" && (
              <motion.div
                key="feedback-pane"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
                className="space-y-6 bg-surface rounded-2xl border border-rule p-6"
              >
                <p className="text-[13px] text-ink-soft">
                  Testimonios que la comunidad ha dejado sobre tu trabajo.
                </p>

                {(!business || reviews === null || reviews.length === 0) ? (
                  <p className="text-[13px] text-ink-faint italic py-8 text-center border border-dashed border-rule">
                    {business && reviews === null ? "Cargando testimonios…" : "Todavía no tienes testimonios publicados."}
                  </p>
                ) : (
                  <div className="space-y-4" id="dashboard-reviews-feed">
                    <div className="border border-rule p-4 flex items-center justify-between">
                      <div>
                        <span className="text-[11px] text-ink-faint block">Puntuación promedio</span>
                        <h4 className="text-2xl font-extrabold text-ink mt-0.5">
                          {Number(business.rating).toFixed(1)} <span className="text-sm text-ink-soft font-ui">/ 5.0</span>
                        </h4>
                      </div>
                      <div className="flex gap-1">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star key={s} className={`w-4 h-4 ${s <= Math.round(Number(business.rating)) ? "text-gold fill-gold" : "text-rule"}`} />
                        ))}
                      </div>
                    </div>

                    <div className="divide-y divide-rule border-t border-b border-rule">
                      {reviews.map((r, idx) => (
                        <div key={idx} className="py-4 space-y-2">
                          <div className="flex justify-between items-start">
                            <div>
                              <span className="text-sm font-medium text-ink block">{r.authorName}</span>
                              <span className="text-[11px] text-ink-faint">{r.createdAt}</span>
                            </div>
                            <span className="flex items-center gap-1 text-sm font-medium text-ink">
                              <Star className="w-3.5 h-3.5 text-gold fill-gold" />
                              {r.rating}
                            </span>
                          </div>
                          <p className="text-[13px] text-ink-soft italic">&ldquo;{r.comment}&rdquo;</p>
                          <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-ink-faint">
                            <span>Honestidad {r.honesty}/5</span>
                            <span>Calidad {r.quality}/5</span>
                            <span>Puntualidad {r.punctuality}/5</span>
                            <span>Trato {r.kindness}/5</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </fieldset>
      </div>
    </div>
  );
}
