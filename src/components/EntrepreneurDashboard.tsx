import React, { useState } from "react";
import { User, Business } from "../types";
import {
  FileText, Wand2, Trash2,
  CheckCircle, Save, Layout, ListCollapse, MessageSquare, Star, Heart,
  Shield, Check, Award
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import ValueBadges from "./ValueBadges";
import { businessService } from "../services/businesses";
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

interface DashboardProps {
  currentUser: User;
  businesses: Business[];
  onSaveBusiness: (business: Business) => void;
  onClose: () => void;
}

export default function EntrepreneurDashboard({
  currentUser,
  businesses,
  onSaveBusiness,
  onClose
}: DashboardProps) {
  // Find if user has an existing business
  const myLinkedBusiness = businesses.find(b => b.ownerId === currentUser.id) || null;

  // Tabs: "profile" | "services" | "ai" | "feedback"
  const [activeTab, setActiveTab] = useState<"profile" | "services" | "ai" | "feedback">("profile");

  // Form states for profile
  const [bName, setBName] = useState(myLinkedBusiness?.name || `${currentUser.displayName} Emprendimiento`);
  const [bSlogan, setBSlogan] = useState(myLinkedBusiness?.slogan || "Servicios honestos para la comunidad");
  const [bCategory, setBCategory] = useState(myLinkedBusiness?.category || CATEGORIES[1]);
  const [bZone, setBZone] = useState(myLinkedBusiness?.zone || ZONES[1]);
  const [bDescription, setBDescription] = useState(myLinkedBusiness?.description || "Por favor redacta la historia y el propósito de tu negocio aquí...");
  const [bValues, setBValues] = useState<string[]>(myLinkedBusiness?.values || ["Honestidad", "Excelencia", "Compromiso"]);
  const [newValueInput, setNewValueInput] = useState("");

  // Contact info
  const [bPhone, setBPhone] = useState(myLinkedBusiness?.contactPhone || "+56 9 ");
  const [bEmail, setBEmail] = useState(myLinkedBusiness?.contactEmail || currentUser.email);
  const [bAddress, setBAddress] = useState(myLinkedBusiness?.contactAddress || "");
  const [bWebsite, setBWebsite] = useState(myLinkedBusiness?.contactWebsite || "");

  // Services catalog
  const [bServices, setBServices] = useState<{ name: string; price?: string; description?: string }[]>(
    myLinkedBusiness?.services || []
  );
  const [newServiceName, setNewServiceName] = useState("");
  const [newServicePrice, setNewServicePrice] = useState("");
  const [newServiceDesc, setNewServiceDesc] = useState("");

  // AI Optimizer State
  const [aiRawDraft, setAiRawDraft] = useState(myLinkedBusiness?.description || "");
  const [aiAspiration, setAiAspiration] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiLoadingProgress, setAiLoadingProgress] = useState("");
  const [aiOptimizedBackup, setAiOptimizedBackup] = useState<any | null>(null);
  const [aiTone, setAiTone] = useState<"compasion" | "excelencia" | "mayordomia">("compasion");

  // Status logs
  const [statusMsg, setStatusMsg] = useState("");
  const [statusErr, setStatusErr] = useState("");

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

  // Save changes to backend
  const handleSaveAll = async () => {
    try {
      const request = {
        name: bName.trim(),
        category: bCategory,
        zone: bZone,
        description: bDescription.trim(),
        slogan: bSlogan.trim() || undefined,
        values: bValues,
        contactPhone: bPhone.trim(),
        contactWhatsapp: `https://wa.me/${bPhone.trim().replace(/\s+/g, "").replace(/\+/g, "")}`,
        contactEmail: bEmail.trim(),
        contactWebsite: bWebsite.trim() || undefined,
        contactAddress: bAddress.trim() || "Dirección de despacho u atención",
        services: bServices
      };

      let saved;
      if (myLinkedBusiness) {
        saved = await businessService.update(myLinkedBusiness.id, request);
      } else {
        saved = await businessService.create(request);
      }

      const mapped: Business = {
        id: saved.id,
        name: saved.name,
        ownerName: saved.ownerName,
        ownerId: saved.ownerId,
        category: saved.category,
        zone: saved.zone,
        description: saved.description,
        slogan: saved.slogan,
        logoUrl: saved.logoUrl,
        coverUrl: saved.coverUrl,
        rating: saved.rating,
        featured: saved.featured,
        values: saved.values || [],
        services: (saved.services || []).map((s: any) => ({
          id: s.id,
          name: s.name,
          price: s.price,
          description: s.description,
          sortOrder: s.sortOrder,
        })),
        reviews: myLinkedBusiness?.reviews || [],
        reviewsCount: saved.reviewsCount || 0,
        contactPhone: saved.contactPhone,
        contactWhatsapp: saved.contactWhatsapp,
        contactEmail: saved.contactEmail,
        contactWebsite: saved.contactWebsite,
        contactAddress: saved.contactAddress,
        createdAt: saved.createdAt,
      };

      onSaveBusiness(mapped);
      setStatusMsg("Tu negocio quedó guardado y publicado en el directorio.");
    } catch (err: any) {
      setStatusErr(err.response?.data?.message || "Error al guardar el negocio.");
    }
    setTimeout(() => setStatusMsg(""), 2000);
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

  return (
    <div className="pb-16 pt-8 px-5 md:px-8 max-w-5xl mx-auto" id="dashboard-container">
      <div className="border-b border-rule pb-5 mb-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <span className="text-xs text-ink-faint">Panel de emprendedor</span>
          <h1 className="text-xl font-extrabold text-ink mt-0.5">
            {myLinkedBusiness ? `Gestionar: ${myLinkedBusiness.name}` : "Publica tu negocio"}
          </h1>
          <p className="text-[13px] text-ink-soft mt-0.5">
            {myLinkedBusiness ? "Edita tu ficha y tu catálogo de servicios." : "Completa los datos para publicarlo en el registro."}
          </p>
        </div>

        <div className="flex gap-2 shrink-0">
          <button
            onClick={handleSaveAll}
            className="bg-brand hover:bg-brand-hover text-white rounded-xl font-medium text-[13px] py-2.5 px-4 flex items-center gap-1.5 transition-colors"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Guardar</span>
          </button>

          <button
            onClick={onClose}
            className="border rounded-xl border-rule text-ink font-medium text-[13px] py-2.5 px-4 hover:bg-page transition-colors"
          >
            Volver al directorio
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="mb-5 bg-good-soft text-good rounded-xl border border-good/30 px-4 py-3 flex items-center gap-2.5 text-[13px]">
          <CheckCircle className="w-4 h-4 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      {statusErr && (
        <div className="mb-5 bg-danger-soft text-danger rounded-xl border border-danger/30 px-4 py-3 flex items-center gap-2.5 text-[13px]">
          <Trash2 className="w-4 h-4 shrink-0" />
          <span>{statusErr}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
        <div className="flex md:flex-col gap-1 md:gap-0.5 overflow-x-auto md:overflow-visible" id="dashboard-nav">
          {([
            { id: "profile" as const, icon: Layout, label: "Perfil y contacto" },
            { id: "services" as const, icon: ListCollapse, label: `Catálogo (${bServices.length})` },
            { id: "ai" as const, icon: Wand2, label: "Optimizador con IA" },
            { id: "feedback" as const, icon: MessageSquare, label: `Testimonios (${myLinkedBusiness?.reviews?.length || 0})` },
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

        <div className="md:col-span-3">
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

                <div className="pt-3 border-t border-rule flex justify-end">
                  <button onClick={handleSaveAll} className="bg-brand hover:bg-brand-hover text-white rounded-xl font-medium text-[13px] py-2.5 px-5 flex items-center gap-1.5 transition-colors">
                    <Save className="w-3.5 h-3.5" />
                    <span>Guardar y publicar</span>
                  </button>
                </div>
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

                {(!myLinkedBusiness || (myLinkedBusiness.reviews?.length || 0) === 0) ? (
                  <p className="text-[13px] text-ink-faint italic py-8 text-center border border-dashed border-rule">
                    Todavía no tienes testimonios publicados.
                  </p>
                ) : (
                  <div className="space-y-4" id="dashboard-reviews-feed">
                    <div className="border border-rule p-4 flex items-center justify-between">
                      <div>
                        <span className="text-[11px] text-ink-faint block">Puntuación promedio</span>
                        <h4 className="text-2xl font-extrabold text-ink mt-0.5">
                          {myLinkedBusiness.rating.toFixed(1)} <span className="text-sm text-ink-soft font-ui">/ 5.0</span>
                        </h4>
                      </div>
                      <div className="flex gap-1">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star key={s} className={`w-4 h-4 ${s <= Math.round(myLinkedBusiness.rating) ? "text-gold fill-gold" : "text-rule"}`} />
                        ))}
                      </div>
                    </div>

                    <div className="divide-y divide-rule border-t border-b border-rule">
                      {(myLinkedBusiness.reviews || []).map((r, idx) => (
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
        </div>
      </div>
    </div>
  );
}
