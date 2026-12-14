import React, { useState, useEffect } from "react";
import { User, Business, Review } from "./types";
import { Search, ShieldCheck, LogOut, Store, Loader2, HeartHandshake, ChevronDown, ClipboardList, UserRound } from "lucide-react";
import BusinessCard from "./components/BusinessCard";
import { categoryColorVar } from "./lib/categoryColor";
import BusinessDetailModal from "./components/BusinessDetailModal";
import AuthModal from "./components/AuthModal";
import EntrepreneurAgreementModal from "./components/EntrepreneurAgreementModal";
import EntrepreneurDashboard from "./components/EntrepreneurDashboard";
import ModerationInbox from "./components/ModerationInbox";
import ContactDataModal from "./components/ContactDataModal";
import ServiceRequestModal from "./components/ServiceRequestModal";
import MyServiceRequests from "./components/MyServiceRequests";
import { motion, AnimatePresence } from "motion/react";
import { businessService } from "./services/businesses";
import { categoryService } from "./services/categories";
import { authService, profileToUser } from "./services/auth";

const DEFAULT_CATEGORIES = [
  "Todos", "Servicios Profesionales", "Construcción y Hogar",
  "Educación y Mentoría", "Salud y Bienestar", "Alimentos y Repostería",
  "Tecnología y Diseño", "Artesanías y Confección"
];

const DEFAULT_ZONES = [
  "Todas", "Zona Centro", "Zona Norte", "Zona Sur", "Zona Este", "Zona Oeste"
];

export default function App() {
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [zones, setZones] = useState(DEFAULT_ZONES);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Todos");
  const [selectedZone, setSelectedZone] = useState("Todas");

  const [selectedBusiness, setSelectedBusiness] = useState<Business | null>(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  // Ficha desde la que se pidió iniciar sesión: se reabre al cerrar el login.
  const [authReturnBusiness, setAuthReturnBusiness] = useState<Business | null>(null);
  // Modo de la sesión: explorar el directorio, gestionar mis negocios o moderar.
  const [mode, setMode] = useState<"explore" | "business" | "moderation" | "requests">("explore");
  const [showAccountMenu, setShowAccountMenu] = useState(false);
  const [showContactModal, setShowContactModal] = useState(false);
  // Tienda a la que se está pidiendo un servicio (specs/003).
  const [requestBusiness, setRequestBusiness] = useState<Business | null>(null);
  // Pidió un servicio sin sesión: al entrar se abre el formulario de esa tienda.
  const [requestAfterAuth, setRequestAfterAuth] = useState(false);
  const [showAgreementModal, setShowAgreementModal] = useState(false);
  const [showSafetyBanner, setShowSafetyBanner] = useState(true);

  useEffect(() => {
    loadInitialData();
  }, []);

  useEffect(() => {
    if (!selectedBusiness || selectedBusiness.reviews !== undefined) return;
    const businessId = selectedBusiness.id;
    businessService.getReviews(businessId).then((page) => {
      const reviews = page.content.map(mapReviewResponse);
      setBusinesses(prev => prev.map(b => b.id === businessId ? { ...b, reviews } : b));
      setSelectedBusiness(prev => prev && prev.id === businessId ? { ...prev, reviews } : prev);
    }).catch((err) => console.error("Error loading reviews", err));
  }, [selectedBusiness]);

  const loadInitialData = async () => {
    try {
      const [bizData, catData, zoneData] = await Promise.all([
        businessService.getAll({ page: 0, size: 50 }),
        categoryService.getAll().catch(() => DEFAULT_CATEGORIES),
        categoryService.getZones().catch(() => DEFAULT_ZONES),
      ]);

      const mapped = bizData.content.map(mapBusinessResponse);
      setBusinesses(mapped);
      setCategories(["Todos", ...catData.slice(1)]);
      setZones(["Todas", ...zoneData.slice(1)]);

      const token = localStorage.getItem("auth_token");
      if (token) {
        try {
          const profile = await authService.getProfile();
          setCurrentUser(profileToUser(profile));
        } catch {
          localStorage.removeItem("auth_token");
          localStorage.removeItem("refresh_token");
        }
      }
    } catch (err) {
      console.error("Error loading data", err);
    } finally {
      setLoading(false);
    }
  };

  const mapBusinessResponse = (b: any): Business => ({
    id: b.id,
    name: b.name,
    ownerName: b.ownerName,
    ownerId: b.ownerId,
    category: b.category,
    zone: b.zone,
    description: b.description,
    slogan: b.slogan,
    logoUrl: b.logoUrl,
    coverUrl: b.coverUrl,
    rating: b.rating,
    featured: b.featured,
    values: b.values || [],
    services: (b.services || []).map((s: any) => ({
      id: s.id,
      name: s.name,
      price: s.price,
      description: s.description,
      sortOrder: s.sortOrder,
    })),
    reviewsCount: b.reviewsCount || 0,
    // Sin sesión el backend los manda en null (contactLocked); la ficha los muestra bloqueados.
    contactPhone: b.contactPhone ?? "",
    contactWhatsapp: b.contactWhatsapp ?? "",
    contactEmail: b.contactEmail ?? "",
    contactWebsite: b.contactWebsite ?? undefined,
    contactAddress: b.contactAddress ?? "",
    createdAt: b.createdAt,
  });

  const mapReviewResponse = (r: any): Review => ({
    id: r.id,
    businessId: r.businessId,
    userId: r.userId,
    authorName: r.authorName,
    rating: r.rating,
    comment: r.comment,
    date: r.createdAt?.split("T")[0],
    createdAt: r.createdAt,
    honesty: r.honesty,
    quality: r.quality,
    punctuality: r.punctuality,
    kindness: r.kindness,
    verifiedClient: r.verifiedClient,
  });

  // Los contactos solo llegan con sesión iniciada (FR-026): al entrar o salir hay que recargar el
  // listado para no quedarse con la copia sin contactos (o, al salir, con la copia que sí los tiene).
  const reloadBusinesses = async (): Promise<Business[]> => {
    const bizData = await businessService.getAll({ page: 0, size: 50 });
    const mapped = bizData.content.map(mapBusinessResponse);
    setBusinesses(mapped);
    return mapped;
  };

  const handleAuthSuccess = async (user: User) => {
    setCurrentUser(user);
    const returnTo = authReturnBusiness;
    closeAuthModal();
    try {
      const fresh = await reloadBusinesses();
      if (returnTo) {
        const business = fresh.find(b => b.id === returnTo.id) ?? returnTo;
        if (requestAfterAuth && business.ownerId !== user.id) {
          setSelectedBusiness(null);
          setRequestBusiness(business);
        } else {
          setSelectedBusiness(business);
        }
      }
      setRequestAfterAuth(false);
    } catch (err) {
      console.error("Error reloading businesses", err);
    }
  };

  const closeAuthModal = () => {
    setShowAuthModal(false);
    setRequestAfterAuth(false);
    if (authReturnBusiness) {
      setSelectedBusiness(authReturnBusiness);
      setAuthReturnBusiness(null);
    }
  };

  const openRequestForm = (business: Business) => {
    if (!currentUser) {
      setAuthReturnBusiness(business);
      setRequestAfterAuth(true);
      setSelectedBusiness(null);
      setShowAuthModal(true);
      return;
    }
    setSelectedBusiness(null);
    setRequestBusiness(business);
  };

  const handleLogOut = () => {
    setShowAccountMenu(false);
    setRequestBusiness(null);
    setCurrentUser(null);
    setMode("explore");
    localStorage.removeItem("auth_token");
    localStorage.removeItem("refresh_token");
    setSelectedBusiness(null);
    reloadBusinesses().catch((err) => console.error("Error reloading businesses", err));
  };

  const handleAddReview = async (businessId: string, newReview: Review) => {
    try {
      const res = await businessService.addReview(businessId, {
        authorName: newReview.authorName,
        rating: newReview.rating,
        comment: newReview.comment,
        honesty: newReview.honesty,
        quality: newReview.quality,
        punctuality: newReview.punctuality,
        kindness: newReview.kindness,
      });

      const review = mapReviewResponse(res);

      setBusinesses(prev =>
        prev.map(b => {
          if (b.id !== businessId) return b;
          const currentReviews = b.reviews || [];
          const newReviews = [review, ...currentReviews];
          const newAvg = parseFloat(
            (newReviews.reduce((sum, r) => sum + r.rating, 0) / newReviews.length).toFixed(1)
          );
          return { ...b, reviews: newReviews, rating: newAvg, reviewsCount: newReviews.length };
        })
      );

      setSelectedBusiness(prev => {
        if (!prev || prev.id !== businessId) return prev;
        const currentReviews = prev.reviews || [];
        const newReviews = [review, ...currentReviews];
        const newAvg = parseFloat(
          (newReviews.reduce((sum, r) => sum + r.rating, 0) / newReviews.length).toFixed(1)
        );
        return { ...prev, reviews: newReviews, rating: newAvg, reviewsCount: newReviews.length };
      });
    } catch (err) {
      console.error("Error adding review", err);
    }
  };

  const filteredBusinesses = businesses.filter(b => {
    const matchesSearch =
      b.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.ownerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.values.some(v => v.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesCategory = selectedCategory === "Todos" || b.category === selectedCategory;
    const matchesZone = selectedZone === "Todas" || b.zone === selectedZone;

    return matchesSearch && matchesCategory && matchesZone;
  });

  if (loading) {
    return (
      <div className="min-h-screen bg-page flex items-center justify-center">
        <div className="text-center space-y-3">
          <Loader2 className="w-6 h-6 animate-spin text-brand mx-auto" />
          <p className="text-xs text-ink-soft">Cargando el directorio...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-page min-h-screen font-sans flex flex-col text-ink" id="app-root-container">
      <header className="bg-surface border-b border-rule sticky top-0 z-30" id="main-directory-header">
        <div className="max-w-6xl mx-auto px-5 md:px-8 py-4 flex justify-between items-center gap-4">
          <button
            type="button"
            onClick={() => { setMode("explore"); setSelectedBusiness(null); }}
            className="flex items-center gap-2.5 text-left"
            id="brand-logo-id"
          >
            <span className="w-9 h-9 rounded-xl bg-brand text-white flex items-center justify-center shrink-0">
              <HeartHandshake className="w-5 h-5" />
            </span>
            {/* En móvil queda solo el ícono: el selector de modo y el menú de cuenta necesitan el ancho. */}
            <span className={currentUser ? "hidden sm:block" : ""}>
              <span className="block text-base font-extrabold text-ink leading-none">
                Directorio Cristiano
              </span>
              <span className="hidden sm:block text-[11px] text-ink-faint mt-0.5">
                Oficios y comercios de la comunidad
              </span>
            </span>
          </button>

          <div className="flex items-center gap-2.5 shrink-0" id="header-user-controls">
            {currentUser ? (
              <>

                {currentUser.isEntrepreneur || currentUser.isModerator ? (
                  <div className="flex gap-1 bg-page rounded-chip p-1" id="mode-switch" role="tablist">
                    {([
                      { id: "explore", label: "Explorar", show: true },
                      { id: "business", label: "Mi negocio", show: !!currentUser.isEntrepreneur },
                      { id: "moderation", label: "Moderación", show: !!currentUser.isModerator },
                    ] as const).filter((m) => m.show).map((m) => (
                      <button
                        key={m.id}
                        role="tab"
                        aria-selected={mode === m.id}
                        onClick={() => { setMode(m.id); setSelectedBusiness(null); }}
                        className={`px-3 py-1.5 rounded-chip text-xs font-semibold transition-colors ${
                          mode === m.id ? "bg-surface text-ink shadow-sm" : "text-ink-soft hover:text-ink"
                        }`}
                        id={`mode-${m.id}`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                ) : (
                  <button
                    onClick={() => setShowAgreementModal(true)}
                    className="rounded-chip border border-rule text-ink text-xs font-semibold py-2 px-3.5 flex items-center gap-1.5 hover:bg-page transition-colors"
                    id="become-entrepreneur"
                  >
                    <Store className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Quiero publicar mi negocio</span>
                    <span className="sm:hidden">Publicar</span>
                  </button>
                )}

                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setShowAccountMenu((v) => !v)}
                    aria-expanded={showAccountMenu}
                    aria-haspopup="menu"
                    className="flex items-center gap-2 rounded-chip border border-rule py-1.5 pl-1.5 pr-2.5 hover:bg-page transition-colors"
                    id="account-menu-trigger"
                  >
                    <span className="w-7 h-7 rounded-full bg-brand-soft text-brand flex items-center justify-center text-[12px] font-extrabold">
                      {currentUser.displayName.trim().charAt(0).toUpperCase()}
                    </span>
                    <span className="hidden md:block text-xs font-semibold text-ink max-w-32 truncate">{currentUser.displayName}</span>
                    <ChevronDown className="w-3.5 h-3.5 text-ink-faint" />
                  </button>
                  {showAccountMenu && (
                    <>
                      <div className="fixed inset-0 z-30" onClick={() => setShowAccountMenu(false)} aria-hidden="true" />
                      <div role="menu" className="absolute right-0 mt-2 w-60 bg-surface border border-rule rounded-2xl shadow-lg p-1.5 z-40" id="account-menu">
                        <div className="px-3 py-2 border-b border-rule mb-1">
                          <p className="text-[13px] font-bold text-ink truncate">{currentUser.displayName}</p>
                          <p className="text-[11px] text-ink-faint truncate">{currentUser.email}</p>
                        </div>
                        <button role="menuitem" type="button"
                          onClick={() => { setShowAccountMenu(false); setSelectedBusiness(null); setMode("requests"); }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] text-ink hover:bg-page text-left"
                          id="menu-my-requests">
                          <ClipboardList className="w-4 h-4 text-ink-soft" />Mis solicitudes
                        </button>
                        <button role="menuitem" type="button"
                          onClick={() => { setShowAccountMenu(false); setShowContactModal(true); }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] text-ink hover:bg-page text-left"
                          id="menu-my-data">
                          <UserRound className="w-4 h-4 text-ink-soft" />Mis datos
                          {!currentUser.hasContactData && <span className="ml-auto w-2 h-2 rounded-full bg-gold" aria-label="Faltan datos" />}
                        </button>
                        <button role="menuitem" type="button" onClick={handleLogOut}
                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] text-ink-soft hover:bg-danger-soft hover:text-danger text-left"
                          id="header-logout-button">
                          <LogOut className="w-4 h-4" />Cerrar sesión
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </>
            ) : (
              <button
                onClick={() => setShowAuthModal(true)}
                className="bg-brand hover:bg-brand-hover text-white text-sm font-semibold rounded-chip py-2.5 px-5 transition-colors shadow-sm"
                id="header-login-trigger"
              >
                Entrar
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-grow w-full" id="root-theme-layout">
        <AnimatePresence mode="wait">
          {mode === "requests" && currentUser ? (
            <motion.div
              key="requests-view"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="w-full"
            >
              <MyServiceRequests onExplore={() => setMode("explore")} />
            </motion.div>
          ) : mode === "moderation" && currentUser?.isModerator ? (
            <motion.div
              key="moderation-view"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="w-full"
            >
              <ModerationInbox
                onDecided={() => { reloadBusinesses().catch((err) => console.error("Error reloading businesses", err)); }}
              />
            </motion.div>
          ) : mode === "business" && currentUser?.isEntrepreneur ? (
            <motion.div
              key="dashboard-view"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="w-full"
            >
              <EntrepreneurDashboard
                currentUser={currentUser}
                onClose={() => setMode("explore")}
                onBusinessesChanged={() => { reloadBusinesses().catch((err) => console.error("Error reloading businesses", err)); }}
              />
            </motion.div>
          ) : (
            <div key="directory-view">
              <section className="bg-surface border-b border-rule" id="directory-hero-banner">
                <div className="max-w-6xl mx-auto px-5 md:px-8 py-10 md:py-14">
                  <div className="max-w-2xl">
                    <h1 className="text-3xl md:text-[2.75rem] font-extrabold leading-[1.1] text-ink">
                      Encuentra oficios y comercios de tu comunidad
                    </h1>
                    <p className="text-base text-ink-soft leading-relaxed mt-3">
                      Con nombre, rubro, zona y lo que otros dicen después de contratar. Todo en
                      un solo lugar, fácil de recorrer.
                    </p>
                  </div>

                  <div className="mt-6 flex flex-col sm:flex-row gap-2 max-w-2xl" id="search-box-halo">
                    <div className="flex-1 relative flex items-center bg-page rounded-chip border border-rule">
                      <Search className="w-4 h-4 text-ink-faint absolute left-4 shrink-0" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Busca un oficio, un nombre o una palabra clave"
                        className="w-full bg-transparent py-3 pl-11 pr-3 text-sm focus:outline-none text-ink placeholder:text-ink-faint"
                        id="search-input-field"
                      />
                    </div>

                    <select
                      value={selectedZone}
                      onChange={(e) => setSelectedZone(e.target.value)}
                      className="bg-page rounded-chip border border-rule text-ink text-sm py-3 px-4 focus:outline-none font-medium"
                      id="zone-select-field"
                    >
                      {zones.map((zone, idx) => (
                        <option key={idx} value={zone}>{zone}</option>
                      ))}
                    </select>
                  </div>

                  <div className="mt-5 flex flex-wrap gap-2" id="hero-category-pills">
                    {categories.filter(c => c !== "Todos").map((cat, idx) => {
                      const isActive = selectedCategory === cat;
                      const color = categoryColorVar(cat);
                      return (
                        <button
                          key={idx}
                          onClick={() => setSelectedCategory(isActive ? "Todos" : cat)}
                          className="inline-flex items-center gap-1.5 rounded-chip px-3 py-1.5 text-[12px] font-semibold border transition-colors"
                          style={
                            isActive
                              ? { background: color, borderColor: color, color: "white" }
                              : {
                                  background: `color-mix(in srgb, ${color} 12%, white)`,
                                  borderColor: `color-mix(in srgb, ${color} 30%, white)`,
                                  color: "var(--color-ink)",
                                }
                          }
                        >
                          <span
                            className="w-1.5 h-1.5 rounded-full shrink-0"
                            style={{ background: isActive ? "white" : color }}
                          />
                          {cat}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </section>

              <div className="max-w-6xl mx-auto px-5 md:px-8 py-8">
                {showSafetyBanner && !currentUser && (
                  <div
                    className="rounded-2xl bg-brand-soft border border-brand/20 pl-4 pr-5 py-3.5 mb-8 flex flex-col md:flex-row md:items-center justify-between gap-3"
                    id="safety-restriction-warning"
                  >
                    <p className="text-[13px] text-ink leading-relaxed max-w-2xl">
                      Los datos de contacto quedan reservados para la comunidad registrada.
                      Crea una cuenta gratuita para verlos y para poder escribir.
                    </p>

                    <div className="flex items-center gap-4 shrink-0">
                      <button
                        onClick={() => setShowAuthModal(true)}
                        className="text-xs font-semibold text-brand hover:text-brand-hover underline underline-offset-2"
                      >
                        Entrar y ver los datos
                      </button>
                      <button
                        onClick={() => setShowSafetyBanner(false)}
                        className="text-xs text-ink-faint hover:text-ink-soft"
                      >
                        Ocultar
                      </button>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-[220px_1fr] gap-10" id="directory-content-sections">

                  <aside className="space-y-6">
                    <div className="bg-surface border border-rule rounded-2xl p-4">
                      <h3 className="text-sm font-bold text-ink mb-3">Rubros</h3>
                      <nav className="flex flex-col gap-0.5 text-[13px]" id="category-filter-links">
                        {categories.map((cat, idx) => {
                          const isActive = selectedCategory === cat;
                          const color = cat === "Todos" ? "var(--color-ink-faint)" : categoryColorVar(cat);
                          return (
                            <button
                              key={idx}
                              onClick={() => setSelectedCategory(cat)}
                              className={`w-full text-left py-2 px-2.5 rounded-xl flex items-center justify-between gap-2 transition-colors ${
                                isActive ? "bg-page font-semibold text-ink" : "text-ink-soft hover:bg-page"
                              }`}
                            >
                              <span className="flex items-center gap-2 min-w-0">
                                <span className="w-2 h-2 rounded-full shrink-0" style={{ background: color }} />
                                <span className="truncate">{cat}</span>
                              </span>
                              <span className="text-[11px] text-ink-faint tabular-nums shrink-0">
                                {cat === "Todos"
                                  ? businesses.length
                                  : businesses.filter(b => b.category === cat).length}
                              </span>
                            </button>
                          );
                        })}
                      </nav>
                    </div>

                    <div className="bg-good-soft border border-good/20 rounded-2xl p-4" id="integrity-panel">
                      <div className="flex items-center gap-1.5 mb-2">
                        <ShieldCheck className="w-4 h-4 text-good shrink-0" />
                        <h4 className="text-sm font-bold text-ink">Compromiso de integridad</h4>
                      </div>
                      <p className="text-[12px] text-ink-soft leading-relaxed">
                        Cada persona que se registra firma un acuerdo de honestidad y trato justo.
                        Por eso el contacto queda protegido hasta que alguien entra con su cuenta:
                        así sabemos quién contacta a quién.
                      </p>
                    </div>
                  </aside>

                  <div id="listings-section">
                    <div className="flex justify-between items-end gap-4 pb-4 mb-5" id="listings-grid-header">
                      <div>
                        <h2 className="text-xl font-extrabold text-ink">
                          {selectedCategory === "Todos" ? "Todos los negocios" : selectedCategory}
                        </h2>
                        <p className="text-xs text-ink-faint mt-0.5">
                          {filteredBusinesses.length} {filteredBusinesses.length === 1 ? "resultado" : "resultados"} en {selectedZone === "Todas" ? "todas las zonas" : selectedZone}
                        </p>
                      </div>

                      {currentUser && (
                        <button
                          onClick={() => (currentUser.isEntrepreneur ? setMode("business") : setShowAgreementModal(true))}
                          className="text-xs font-semibold text-brand hover:text-brand-hover underline underline-offset-2 shrink-0"
                          id="grid-add-business-cta"
                        >
                          {businesses.some(b => b.ownerId === currentUser.id) ? "Editar mi negocio" : "Publicar mi negocio"}
                        </button>
                      )}
                    </div>

                    {filteredBusinesses.length === 0 ? (
                      <div className="text-center py-16 px-6 bg-surface border border-dashed border-rule rounded-2xl" id="listings-empty-pane">
                        <h4 className="text-lg font-bold text-ink mb-1.5">No hay coincidencias</h4>
                        <p className="text-[13px] text-ink-soft max-w-sm mx-auto leading-relaxed mb-4">
                          Prueba con otro rubro, otra zona, u otra palabra. También puedes quitar
                          todos los filtros de una vez.
                        </p>
                        <button
                          onClick={() => { setSearchQuery(""); setSelectedCategory("Todos"); setSelectedZone("Todas"); }}
                          className="text-xs font-semibold text-brand hover:text-brand-hover underline underline-offset-2"
                        >
                          Quitar filtros
                        </button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5" id="businesses-card-layout-grid">
                        {filteredBusinesses.map((b) => (
                          <BusinessCard
                            key={b.id}
                            business={b}
                            onClick={() => setSelectedBusiness(b)}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </AnimatePresence>
      </main>

      <AnimatePresence>
        {selectedBusiness && (
          <BusinessDetailModal
            business={selectedBusiness}
            currentUser={currentUser}
            onClose={() => setSelectedBusiness(null)}
            onTriggerAuth={() => {
              setAuthReturnBusiness(selectedBusiness);
              setSelectedBusiness(null);
              setShowAuthModal(true);
            }}
            onAddReview={handleAddReview}
            onRequestService={() => openRequestForm(selectedBusiness)}
            onSuspended={() => {
              setSelectedBusiness(null);
              reloadBusinesses().catch((err) => console.error("Error reloading businesses", err));
            }}
          />
        )}

        {showAgreementModal && (
          <EntrepreneurAgreementModal
            onClose={() => setShowAgreementModal(false)}
            onActivated={(user) => {
              setCurrentUser(user);
              setShowAgreementModal(false);
              setSelectedBusiness(null);
              setMode("business");
            }}
          />
        )}

        {requestBusiness && currentUser && (
          <ServiceRequestModal
            business={requestBusiness}
            user={currentUser}
            onClose={() => setRequestBusiness(null)}
            onUserUpdated={setCurrentUser}
            onViewMine={() => { setRequestBusiness(null); setMode("requests"); }}
          />
        )}

        {showContactModal && currentUser && (
          <ContactDataModal
            user={currentUser}
            onClose={() => setShowContactModal(false)}
            onSaved={(user) => { setCurrentUser(user); setShowContactModal(false); }}
          />
        )}

        {showAuthModal && (
          <AuthModal
            onClose={closeAuthModal}
            onSuccess={handleAuthSuccess}
          />
        )}
      </AnimatePresence>

      <footer className="border-t border-rule bg-ink text-white/70 text-xs py-10 mt-16" id="footer-directory-credits">
        <div className="max-w-6xl mx-auto px-5 md:px-8 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <span className="text-base font-extrabold text-white">Directorio Cristiano</span>
            <p className="text-white/60 leading-relaxed max-w-xs mt-2">
              Conecta, favorece y sostiene el trabajo de comerciantes y profesionales de la
              comunidad, bajo un mismo acuerdo de honestidad y trato justo.
            </p>
          </div>

          <div>
            <h4 className="text-white font-semibold mb-2">Compromiso</h4>
            <ul className="space-y-1 text-white/60">
              <li>Acuerdo de honestidad</li>
              <li>Contacto reservado hasta iniciar sesión</li>
              <li>Reseñas solo de la comunidad registrada</li>
            </ul>
          </div>

          <div>
            <h4 className="text-white font-semibold mb-2">Acerca del directorio</h4>
            <p className="text-white/60 leading-relaxed">
              Iniciativa de digitalización cooperativa para emprendedores y pymes locales.
            </p>
            <p className="text-white/40 mt-2">
              &copy; {new Date().getFullYear()} Directorio Cristiano.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}


