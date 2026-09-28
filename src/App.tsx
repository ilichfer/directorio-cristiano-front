import React, { useState, useEffect } from "react";
import { User, Business, Review } from "./types";
import { Search, ShieldCheck, LogOut, Settings, Loader2 } from "lucide-react";
import BusinessCard from "./components/BusinessCard";
import BusinessDetailModal from "./components/BusinessDetailModal";
import AuthModal from "./components/AuthModal";
import EntrepreneurDashboard from "./components/EntrepreneurDashboard";
import { motion, AnimatePresence } from "motion/react";
import { businessService } from "./services/businesses";
import { categoryService } from "./services/categories";
import { authService } from "./services/auth";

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
  const [showDashboard, setShowDashboard] = useState(false);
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
          setCurrentUser({
            id: profile.id,
            email: profile.email,
            displayName: profile.displayName,
            userType: profile.userType,
            isVerified: profile.isVerified,
            pastoralVerification: profile.pastoralVerification,
            verificationStep: profile.verificationStep as any,
            church: profile.church || undefined,
            pastorName: profile.pastorName || undefined,
            authProvider: profile.authProvider,
          });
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
    contactPhone: b.contactPhone,
    contactWhatsapp: b.contactWhatsapp,
    contactEmail: b.contactEmail,
    contactWebsite: b.contactWebsite,
    contactAddress: b.contactAddress,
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

  const handleAuthSuccess = (user: User) => {
    setCurrentUser(user);
    setShowAuthModal(false);
  };

  const handleLogOut = () => {
    setCurrentUser(null);
    setShowDashboard(false);
    localStorage.removeItem("auth_token");
    localStorage.removeItem("refresh_token");
  };

  const handleSaveBusiness = async (updatedB: Business) => {
    try {
      setBusinesses(prev => {
        const idx = prev.findIndex(b => b.id === updatedB.id);
        if (idx !== -1) {
          const copy = [...prev];
          copy[idx] = updatedB;
          return copy;
        }
        return [...prev, updatedB];
      });
    } catch (err) {
      console.error("Error saving business", err);
    }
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
      <div className="min-h-screen bg-paper flex items-center justify-center">
        <div className="text-center space-y-3">
          <Loader2 className="w-6 h-6 animate-spin text-accent mx-auto" />
          <p className="text-xs text-ink-soft">Abriendo el registro...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-paper min-h-screen font-ui flex flex-col text-ink" id="app-root-container">
      <header className="border-b border-rule" id="main-directory-header">
        <div className="max-w-6xl mx-auto px-5 md:px-8 py-5 flex justify-between items-start gap-4">
          <button
            type="button"
            onClick={() => { setShowDashboard(false); setSelectedBusiness(null); }}
            className="text-left"
            id="brand-logo-id"
          >
            <span className="font-display text-xl font-semibold text-ink leading-none">
              Directorio Cristiano
            </span>
            <span className="block text-[11px] text-ink-soft italic font-display mt-1">
              Registro de oficios y comercios de la comunidad
            </span>
          </button>

          <div className="flex items-center gap-2.5 shrink-0" id="header-user-controls">
            {currentUser ? (
              <>
                <div className="hidden md:flex flex-col items-end mr-1 leading-tight">
                  <span className="text-xs font-medium text-ink">{currentUser.displayName}</span>
                  <span className="text-[11px] text-ink-faint">{currentUser.email}</span>
                </div>

                {currentUser.userType === "entrepreneur" && (
                  <button
                    onClick={() => setShowDashboard(!showDashboard)}
                    className="border border-rule-strong text-ink text-xs font-medium py-2 px-3.5 flex items-center gap-1.5 hover:bg-card transition-colors"
                    id="toggle-dashboard"
                  >
                    <Settings className="w-3.5 h-3.5" />
                    <span>{showDashboard ? "Ver directorio" : "Mi panel"}</span>
                  </button>
                )}

                <button
                  onClick={handleLogOut}
                  className="text-ink-soft hover:text-accent p-2 transition-colors shrink-0"
                  title="Cerrar sesión"
                  id="header-logout-button"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </>
            ) : (
              <button
                onClick={() => setShowAuthModal(true)}
                className="bg-ink hover:bg-accent text-paper text-xs font-medium py-2.5 px-4 transition-colors"
                id="header-login-trigger"
              >
                Entrar
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-grow w-full max-w-6xl mx-auto px-5 md:px-8 py-8" id="root-theme-layout">
        <AnimatePresence mode="wait">
          {showDashboard && currentUser ? (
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
                businesses={businesses}
                onSaveBusiness={handleSaveBusiness}
                onClose={() => setShowDashboard(false)}
              />
            </motion.div>
          ) : (
            <div key="directory-view">
              <section className="border-b border-rule pb-8 mb-8" id="directory-hero-banner">
                <div className="max-w-2xl">
                  <h1 className="font-display text-3xl md:text-[2.5rem] leading-[1.1] text-ink">
                    Oficios y comercios de la comunidad, en un mismo registro.
                  </h1>
                  <p className="text-sm text-ink-soft leading-relaxed max-w-xl mt-3">
                    Encuentra a quién ya conoces por su trabajo — o a quien todavía no conoces.
                    Cada entrada lleva nombre, oficio, zona y lo que otros han dicho tras
                    contratarlo.
                  </p>
                </div>

                <div className="mt-6 flex flex-col sm:flex-row border border-ink/25 max-w-2xl" id="search-box-halo">
                  <div className="flex-1 relative flex items-center border-b sm:border-b-0 sm:border-r border-ink/25">
                    <Search className="w-4 h-4 text-ink-faint absolute left-3.5 shrink-0" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Busca un oficio, un nombre o una palabra clave"
                      className="w-full bg-transparent py-3 pl-10 pr-3 text-sm focus:outline-none text-ink placeholder:text-ink-faint"
                      id="search-input-field"
                    />
                  </div>

                  <select
                    value={selectedZone}
                    onChange={(e) => setSelectedZone(e.target.value)}
                    className="bg-transparent text-ink text-sm py-3 px-3.5 focus:outline-none font-medium"
                    id="zone-select-field"
                  >
                    {zones.map((zone, idx) => (
                      <option key={idx} value={zone}>{zone}</option>
                    ))}
                  </select>
                </div>
              </section>

              {showSafetyBanner && !currentUser && (
                <div
                  className="border-l-2 border-accent bg-card pl-4 pr-5 py-3.5 mb-8 flex flex-col md:flex-row md:items-center justify-between gap-3"
                  id="safety-restriction-warning"
                >
                  <p className="text-[13px] text-ink-soft leading-relaxed max-w-2xl">
                    Los datos de contacto quedan reservados para la comunidad registrada.
                    Crea una cuenta gratuita para verlos y para poder escribir.
                  </p>

                  <div className="flex items-center gap-4 shrink-0">
                    <button
                      onClick={() => setShowAuthModal(true)}
                      className="text-xs font-medium text-accent hover:text-accent-hover underline underline-offset-2"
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

              <div className="grid grid-cols-1 lg:grid-cols-[200px_1fr] gap-10" id="directory-content-sections">

                <aside className="space-y-8">
                  <div>
                    <h3 className="font-display italic text-sm text-ink-soft mb-3">Rubros</h3>
                    <nav className="flex flex-col text-[13px]" id="category-filter-links">
                      {categories.map((cat, idx) => (
                        <button
                          key={idx}
                          onClick={() => setSelectedCategory(cat)}
                          className={`w-full text-left py-1.5 border-l-2 pl-3 flex items-center justify-between transition-colors ${
                            selectedCategory === cat
                              ? "border-accent text-ink font-medium"
                              : "border-transparent text-ink-soft hover:text-ink hover:border-rule-strong"
                          }`}
                        >
                          <span>{cat}</span>
                          <span className="text-[11px] text-ink-faint tabular-nums">
                            {cat === "Todos"
                              ? businesses.length
                              : businesses.filter(b => b.category === cat).length}
                          </span>
                        </button>
                      ))}
                    </nav>
                  </div>

                  <div className="border border-rule p-4" id="integrity-panel">
                    <div className="flex items-center gap-1.5 mb-2">
                      <ShieldCheck className="w-3.5 h-3.5 text-verified shrink-0" />
                      <h4 className="font-display italic text-sm text-ink">Compromiso de integridad</h4>
                    </div>
                    <p className="text-[12px] text-ink-soft leading-relaxed">
                      Cada persona que se registra firma un acuerdo de honestidad y trato justo.
                      Por eso el contacto queda protegido hasta que alguien entra con su cuenta:
                      así sabemos quién contacta a quién.
                    </p>
                  </div>
                </aside>

                <div id="listings-section">
                  <div className="flex justify-between items-end gap-4 border-b border-rule pb-3 mb-1" id="listings-grid-header">
                    <div>
                      <h2 className="font-display text-lg text-ink">
                        {selectedCategory === "Todos" ? "Todas las entradas" : selectedCategory}
                      </h2>
                      <p className="text-xs text-ink-faint mt-0.5">
                        {filteredBusinesses.length} {filteredBusinesses.length === 1 ? "resultado" : "resultados"} en {selectedZone === "Todas" ? "todas las zonas" : selectedZone}
                      </p>
                    </div>

                    {currentUser && currentUser.userType === "entrepreneur" && (
                      <button
                        onClick={() => setShowDashboard(true)}
                        className="text-xs font-medium text-accent hover:text-accent-hover underline underline-offset-2 shrink-0"
                        id="grid-add-business-cta"
                      >
                        {businesses.some(b => b.ownerId === currentUser.id) ? "Editar mi negocio" : "Publicar mi negocio"}
                      </button>
                    )}
                  </div>

                  {filteredBusinesses.length === 0 ? (
                    <div className="text-center py-16 px-6" id="listings-empty-pane">
                      <h4 className="font-display text-lg text-ink mb-1.5">No hay coincidencias</h4>
                      <p className="text-[13px] text-ink-soft max-w-sm mx-auto leading-relaxed mb-4">
                        Prueba con otro rubro, otra zona, u otra palabra. También puedes quitar
                        todos los filtros de una vez.
                      </p>
                      <button
                        onClick={() => { setSearchQuery(""); setSelectedCategory("Todos"); setSelectedZone("Todas"); }}
                        className="text-xs font-medium text-accent hover:text-accent-hover underline underline-offset-2"
                      >
                        Quitar filtros
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-col" id="businesses-card-layout-grid">
                      {filteredBusinesses.map((b, i) => (
                        <BusinessCard
                          key={b.id}
                          business={b}
                          index={i}
                          onClick={() => setSelectedBusiness(b)}
                        />
                      ))}
                    </div>
                  )}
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
            onTriggerAuth={() => { setSelectedBusiness(null); setShowAuthModal(true); }}
            onAddReview={handleAddReview}
          />
        )}

        {showAuthModal && (
          <AuthModal
            onClose={() => setShowAuthModal(false)}
            onSuccess={handleAuthSuccess}
          />
        )}
      </AnimatePresence>

      <footer className="border-t border-rule bg-ink text-paper/70 text-xs py-10 mt-16" id="footer-directory-credits">
        <div className="max-w-6xl mx-auto px-5 md:px-8 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <span className="font-display text-base text-paper">Directorio Cristiano</span>
            <p className="text-paper/60 leading-relaxed max-w-xs mt-2">
              Conecta, favorece y sostiene el trabajo de comerciantes y profesionales de la
              comunidad, bajo un mismo acuerdo de honestidad y trato justo.
            </p>
          </div>

          <div>
            <h4 className="text-paper font-medium mb-2">Compromiso</h4>
            <ul className="space-y-1 text-paper/60">
              <li>Acuerdo de honestidad</li>
              <li>Contacto reservado hasta iniciar sesión</li>
              <li>Reseñas solo de la comunidad registrada</li>
            </ul>
          </div>

          <div>
            <h4 className="text-paper font-medium mb-2">Acerca del registro</h4>
            <p className="text-paper/60 leading-relaxed">
              Iniciativa de digitalización cooperativa para emprendedores y pymes locales.
            </p>
            <p className="text-paper/40 mt-2">
              &copy; {new Date().getFullYear()} Directorio Cristiano.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}


