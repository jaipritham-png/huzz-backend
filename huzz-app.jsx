import React, { useState, useMemo, useEffect, useRef } from "react";
import { Search, MapPin, Clock, Plus, Minus, X, ShoppingBag, Home, Grid3x3, User, Leaf, ChevronRight, Check, Loader2 } from "lucide-react";

const FONTS = `
@import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600;9..144,700&family=Inter:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500&display=swap');
`;

const CATEGORIES = [
  { id: "oils", label: "Cold-Pressed Oils & Ghee" },
  { id: "grains", label: "Millet & Ancient Grains" },
  { id: "drinks", label: "Adaptogenic Drinks" },
  { id: "honey", label: "Raw Honey & Jaggery" },
  { id: "spices", label: "Artisanal Spice Blends" },
  { id: "mithai", label: "Clean-Label Mithai" },
];

const PRODUCTS = [
  { id: 1, name: "Wood-Pressed Sesame Oil", brand: "Kaanchi Estates", origin: "Coimbatore, TN", cat: "oils", price: 640, unit: "500ml", tag: "No preservatives", accent: "brass" },
  { id: 2, name: "A2 Bilona Ghee", brand: "Girivan Dairy", origin: "Kutch, GJ", cat: "oils", price: 1450, unit: "500ml", tag: "Vedic bilona method", accent: "spice" },
  { id: 3, name: "Foxtail Millet Upma Mix", brand: "Ammakud", origin: "Bengaluru, KA", cat: "grains", price: 285, unit: "350g", tag: "Zero refined sugar", accent: "sage" },
  { id: 4, name: "Ashwagandha Cold Brew", brand: "Terra Botanica", origin: "Dehradun, UK", cat: "drinks", price: 195, unit: "250ml", tag: "Adaptogenic", accent: "brass" },
  { id: 5, name: "Wild Forest Honey", brand: "Araku Apiaries", origin: "Araku Valley, AP", cat: "honey", price: 780, unit: "400g", tag: "Single-origin", accent: "spice" },
  { id: 6, name: "Coorg Cardamom & Clove Blend", brand: "Malenadu Masala", origin: "Coorg, KA", cat: "spices", price: 340, unit: "100g", tag: "Estate grown", accent: "sage" },
  { id: 7, name: "Date & Ragi Laddoo", brand: "Ojas Kitchen", origin: "Jaipur, RJ", cat: "mithai", price: 420, unit: "6 pcs", tag: "No refined sugar", accent: "brass" },
  { id: 8, name: "Palm Jaggery Powder", brand: "Kanyakumari Naturals", origin: "Kanyakumari, TN", cat: "honey", price: 220, unit: "500g", tag: "Sun-dried", accent: "sage" },
];

const accentMap = {
  brass: { ring: "#B8935B", bg: "#B8935B22" },
  spice: { ring: "#9A3B2E", bg: "#9A3B2E22" },
  sage: { ring: "#7C9473", bg: "#7C947322" },
};

function ProvenanceStamp({ origin, accent }) {
  const c = accentMap[accent];
  return (
    <div
      className="absolute -top-2 -right-2 flex items-center justify-center rounded-full border-2 select-none"
      style={{
        width: 62,
        height: 62,
        borderColor: c.ring,
        background: "#14231C",
        transform: "rotate(-8deg)",
        boxShadow: "0 2px 8px rgba(0,0,0,0.35)",
      }}
    >
      <span
        className="text-center leading-tight px-1"
        style={{
          fontFamily: "'IBM Plex Mono', monospace",
          fontSize: 8,
          letterSpacing: "0.02em",
          color: c.ring,
        }}
      >
        {origin.split(",")[0].toUpperCase()}
      </span>
    </div>
  );
}

const CART_KEY = "huzz-cart-v1";
const ORDERS_KEY = "huzz-orders-v1";

export default function HuzzApp() {
  const [screen, setScreen] = useState("splash");
  const [activeTab, setActiveTab] = useState("home");
  const [query, setQuery] = useState("");
  const [activeCat, setActiveCat] = useState("all");
  const [cart, setCart] = useState({});
  const [orders, setOrders] = useState([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [dataLoaded, setDataLoaded] = useState(false);
  const [checkoutState, setCheckoutState] = useState("idle"); // idle | placing | placed
  const hasLoadedRef = useRef(false);

  // Load persisted cart + orders on mount
  useEffect(() => {
    async function loadData() {
      try {
        const [cartResult, ordersResult] = await Promise.allSettled([
          window.storage.get(CART_KEY, false),
          window.storage.get(ORDERS_KEY, false),
        ]);
        if (cartResult.status === "fulfilled" && cartResult.value) {
          setCart(JSON.parse(cartResult.value.value));
        }
        if (ordersResult.status === "fulfilled" && ordersResult.value) {
          setOrders(JSON.parse(ordersResult.value.value));
        }
      } catch (err) {
        console.error("Failed to load saved data:", err);
      } finally {
        hasLoadedRef.current = true;
        setDataLoaded(true);
      }
    }
    loadData();
  }, []);

  // Persist cart whenever it changes (after initial load)
  useEffect(() => {
    if (!hasLoadedRef.current) return;
    (async () => {
      try {
        await window.storage.set(CART_KEY, JSON.stringify(cart), false);
      } catch (err) {
        console.error("Failed to save cart:", err);
      }
    })();
  }, [cart]);

  const filtered = useMemo(() => {
    return PRODUCTS.filter((p) => {
      const matchesCat = activeCat === "all" || p.cat === activeCat;
      const matchesQuery =
        query.trim() === "" ||
        p.name.toLowerCase().includes(query.toLowerCase()) ||
        p.brand.toLowerCase().includes(query.toLowerCase());
      return matchesCat && matchesQuery;
    });
  }, [query, activeCat]);

  const cartCount = Object.values(cart).reduce((a, b) => a + b, 0);
  const cartTotal = Object.entries(cart).reduce((sum, [id, qty]) => {
    const p = PRODUCTS.find((p) => p.id === Number(id));
    return sum + (p ? p.price * qty : 0);
  }, 0);

  const addToCart = (id) => setCart((c) => ({ ...c, [id]: (c[id] || 0) + 1 }));
  const removeFromCart = (id) =>
    setCart((c) => {
      const next = { ...c };
      if (!next[id]) return next;
      next[id] -= 1;
      if (next[id] <= 0) delete next[id];
      return next;
    });

  const placeOrder = async () => {
    if (Object.keys(cart).length === 0) return;
    setCheckoutState("placing");
    const order = {
      id: `HUZZ-${Date.now().toString().slice(-6)}`,
      items: Object.entries(cart).map(([id, qty]) => {
        const p = PRODUCTS.find((p) => p.id === Number(id));
        return { id: Number(id), name: p?.name, qty, price: p?.price };
      }),
      total: cartTotal,
      placedAt: new Date().toISOString(),
    };
    try {
      const nextOrders = [order, ...orders];
      await window.storage.set(ORDERS_KEY, JSON.stringify(nextOrders), false);
      setOrders(nextOrders);
      setCart({});
      setCheckoutState("placed");
      setTimeout(() => {
        setCheckoutState("idle");
        setCartOpen(false);
      }, 1600);
    } catch (err) {
      console.error("Failed to place order:", err);
      setCheckoutState("idle");
    }
  };

  return (
    <div
      className="w-full min-h-screen flex items-center justify-center py-6"
      style={{ background: "#0B140F", fontFamily: "'Inter', sans-serif" }}
    >
      <style>{FONTS}</style>
      <div
        className="relative w-full max-w-sm rounded-[2.2rem] overflow-hidden flex flex-col"
        style={{
          height: 780,
          background: "#14231C",
          border: "1px solid #2A3F32",
          boxShadow: "0 30px 60px -20px rgba(0,0,0,0.6)",
        }}
      >
        {/* Splash / intro */}
        {screen === "splash" && (
          <div
            className="absolute inset-0 z-20 flex flex-col items-center justify-between px-8 py-14"
            style={{
              background: "radial-gradient(circle at 50% 20%, #1A2C22 0%, #0F1D16 70%)",
            }}
          >
            <div />
            <div className="flex flex-col items-center text-center">
              <div
                className="flex items-center justify-center rounded-full mb-6"
                style={{ width: 72, height: 72, border: "1.5px solid #B8935B" }}
              >
                <Leaf size={28} color="#B8935B" strokeWidth={1.5} />
              </div>
              <span
                style={{
                  fontFamily: "'Fraunces', serif",
                  fontWeight: 600,
                  fontSize: 44,
                  color: "#F3ECDD",
                  letterSpacing: "-0.01em",
                }}
              >
                HUZZ
              </span>
              <span
                style={{
                  fontFamily: "'IBM Plex Mono', monospace",
                  fontSize: 11.5,
                  color: "#8FA888",
                  letterSpacing: "0.04em",
                  marginTop: 10,
                }}
              >
                RARE INDIAN. RUN CLEAN.
              </span>
              <p style={{ fontSize: 13, color: "#C9C0A8", marginTop: 18, lineHeight: 1.6, maxWidth: 240 }}>
                Curated premium and luxury Indian brands, delivered fast — with health at the center of every pick.
              </p>
            </div>
            <div className="flex flex-col items-center w-full">
              <button
                onClick={() => setScreen("app")}
                disabled={!dataLoaded}
                className="w-full flex items-center justify-center gap-2 rounded-xl py-3.5 mb-4"
                style={{ background: "#B8935B", color: "#14231C", fontWeight: 700, fontSize: 14, opacity: dataLoaded ? 1 : 0.6 }}
              >
                {dataLoaded ? (
                  <>Enter HUZZ <ChevronRight size={16} /></>
                ) : (
                  <><Loader2 size={16} className="animate-spin" /> Loading...</>
                )}
              </button>
              <span style={{ fontSize: 10.5, color: "#5C6B60", fontFamily: "'IBM Plex Mono', monospace" }}>
                Founded by ANSTRO Ltd.
              </span>
            </div>
          </div>
        )}

        {/* Header */}
        <div className="px-5 pt-6 pb-4" style={{ background: "#14231C" }}>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-baseline gap-1">
              <span
                style={{
                  fontFamily: "'Fraunces', serif",
                  fontWeight: 600,
                  fontSize: 26,
                  color: "#F3ECDD",
                  letterSpacing: "-0.01em",
                }}
              >
                HUZZ
              </span>
              <Leaf size={14} color="#7C9473" strokeWidth={2.5} />
            </div>
            <button
              onClick={() => setCartOpen(true)}
              className="relative flex items-center justify-center rounded-full"
              style={{ width: 38, height: 38, background: "#1E3229", border: "1px solid #2A3F32" }}
            >
              <ShoppingBag size={17} color="#F3ECDD" />
              {cartCount > 0 && (
                <span
                  className="absolute -top-1 -right-1 flex items-center justify-center rounded-full"
                  style={{ width: 18, height: 18, background: "#9A3B2E", fontSize: 10, color: "#F3ECDD", fontWeight: 700 }}
                >
                  {cartCount}
                </span>
              )}
            </button>
          </div>

          <div className="flex items-center gap-1.5 mb-4" style={{ color: "#C9C0A8" }}>
            <Clock size={13} />
            <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11.5 }}>
              14 min curated delivery
            </span>
            <span style={{ fontSize: 11 }}>·</span>
            <MapPin size={13} />
            <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11.5 }}>Bandra West</span>
          </div>

          <div
            className="flex items-center gap-2 rounded-xl px-3.5 py-2.5"
            style={{ background: "#1E3229", border: "1px solid #2A3F32" }}
          >
            <Search size={16} color="#8A9B8E" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search rare brands, ghee, millets..."
              className="bg-transparent outline-none flex-1"
              style={{ color: "#F3ECDD", fontSize: 13.5, fontFamily: "'Inter', sans-serif" }}
            />
          </div>
        </div>

        {activeTab === "profile" ? (
        <div className="flex-1 overflow-y-auto px-5 pb-24">
          <div
            className="rounded-2xl p-5 flex flex-col items-center text-center mb-4"
            style={{ background: "#1A2C22", border: "1px solid #2A3F32" }}
          >
            <div
              className="flex items-center justify-center rounded-full mb-3"
              style={{ width: 64, height: 64, background: "#B8935B22", border: "1.5px solid #B8935B" }}
            >
              <User size={26} color="#B8935B" />
            </div>
            <span style={{ fontFamily: "'Fraunces', serif", fontSize: 18, color: "#F3ECDD", fontWeight: 600 }}>
              Jai Pritam SK
            </span>
            <span
              style={{
                fontFamily: "'IBM Plex Mono', monospace",
                fontSize: 10.5,
                color: "#8FA888",
                letterSpacing: "0.03em",
                marginTop: 4,
              }}
            >
              FOUNDER & CURATOR, HUZZ
            </span>
            <p style={{ fontSize: 12, color: "#8A9B8E", marginTop: 12, lineHeight: 1.6 }}>
              Building HUZZ to bring India's rarest premium and luxury health-first
              brands to your door in minutes.
            </p>
          </div>

          <div className="rounded-2xl p-4 mb-4" style={{ background: "#1A2C22", border: "1px solid #2A3F32" }}>
            <span
              style={{
                fontFamily: "'IBM Plex Mono', monospace",
                fontSize: 10,
                color: "#7C9473",
                fontWeight: 600,
                letterSpacing: "0.03em",
              }}
            >
              ABOUT HUZZ
            </span>
            <p style={{ fontSize: 12, color: "#C9C0A8", marginTop: 8, lineHeight: 1.6 }}>
              A curated quick-commerce app for premium and luxury Indian brands you
              won't find on every shelf — with a focus on clean, healthy eating.
            </p>
          </div>

          <div className="rounded-2xl p-4" style={{ background: "#1A2C22", border: "1px solid #2A3F32" }}>
            <span
              style={{
                fontFamily: "'IBM Plex Mono', monospace",
                fontSize: 10,
                color: "#7C9473",
                fontWeight: 600,
                letterSpacing: "0.03em",
              }}
            >
              ORDER HISTORY
            </span>
            {orders.length === 0 ? (
              <p style={{ fontSize: 12, color: "#8A9B8E", marginTop: 8 }}>
                No orders yet. Your placed orders will show up here.
              </p>
            ) : (
              <div className="mt-3 space-y-3">
                {orders.map((o) => (
                  <div key={o.id} className="pb-3" style={{ borderBottom: "1px solid #2A3F32" }}>
                    <div className="flex items-center justify-between mb-1">
                      <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, color: "#F3ECDD", fontWeight: 600 }}>
                        {o.id}
                      </span>
                      <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, color: "#B8935B", fontWeight: 600 }}>
                        ₹{o.total}
                      </span>
                    </div>
                    <span style={{ fontSize: 10.5, color: "#8A9B8E" }}>
                      {o.items.length} item{o.items.length > 1 ? "s" : ""} · {new Date(o.placedAt).toLocaleDateString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
        ) : (
        <>
        {/* Category rail */}
        <div className="flex gap-2 px-5 pb-3 overflow-x-auto" style={{ scrollbarWidth: "none" }}>
          <button
            onClick={() => setActiveCat("all")}
            className="flex-shrink-0 px-3.5 py-1.5 rounded-full whitespace-nowrap"
            style={{
              fontFamily: "'IBM Plex Mono', monospace",
              fontSize: 11,
              background: activeCat === "all" ? "#B8935B" : "#1E3229",
              color: activeCat === "all" ? "#14231C" : "#C9C0A8",
              border: "1px solid " + (activeCat === "all" ? "#B8935B" : "#2A3F32"),
              fontWeight: 600,
            }}
          >
            All
          </button>
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              onClick={() => setActiveCat(c.id)}
              className="flex-shrink-0 px-3.5 py-1.5 rounded-full whitespace-nowrap"
              style={{
                fontFamily: "'IBM Plex Mono', monospace",
                fontSize: 11,
                background: activeCat === c.id ? "#B8935B" : "#1E3229",
                color: activeCat === c.id ? "#14231C" : "#C9C0A8",
                border: "1px solid " + (activeCat === c.id ? "#B8935B" : "#2A3F32"),
                fontWeight: 600,
              }}
            >
              {c.label}
            </button>
          ))}
        </div>

        {/* Product grid */}
        <div className="flex-1 overflow-y-auto px-5 pb-24">
          <div className="grid grid-cols-2 gap-3">
            {filtered.map((p) => (
              <div
                key={p.id}
                className="relative rounded-2xl p-3 flex flex-col"
                style={{ background: "#1A2C22", border: "1px solid #2A3F32" }}
              >
                <ProvenanceStamp origin={p.origin} accent={p.accent} />
                <div
                  className="rounded-xl mb-2.5 flex items-center justify-center"
                  style={{ height: 76, background: accentMap[p.accent].bg }}
                >
                  <Leaf size={22} color={accentMap[p.accent].ring} strokeWidth={1.5} />
                </div>
                <span
                  style={{
                    fontFamily: "'IBM Plex Mono', monospace",
                    fontSize: 9,
                    color: "#7C9473",
                    fontWeight: 600,
                    letterSpacing: "0.03em",
                  }}
                >
                  {p.tag.toUpperCase()}
                </span>
                <span
                  style={{
                    fontFamily: "'Fraunces', serif",
                    fontSize: 14,
                    color: "#F3ECDD",
                    fontWeight: 500,
                    lineHeight: 1.25,
                    margin: "3px 0 2px",
                  }}
                >
                  {p.name}
                </span>
                <span style={{ fontSize: 10.5, color: "#8A9B8E", marginBottom: 8 }}>
                  {p.brand} · {p.origin}
                </span>

                <div className="mt-auto flex items-center justify-between">
                  <div>
                    <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 13, color: "#F3ECDD", fontWeight: 600 }}>
                      ₹{p.price}
                    </span>
                    <span style={{ fontSize: 10, color: "#8A9B8E" }}> / {p.unit}</span>
                  </div>
                </div>

                {cart[p.id] ? (
                  <div
                    className="flex items-center justify-between rounded-lg mt-2 px-1 py-1"
                    style={{ background: "#B8935B" }}
                  >
                    <button onClick={() => removeFromCart(p.id)} className="p-1">
                      <Minus size={13} color="#14231C" />
                    </button>
                    <span style={{ fontSize: 12, fontWeight: 700, color: "#14231C" }}>{cart[p.id]}</span>
                    <button onClick={() => addToCart(p.id)} className="p-1">
                      <Plus size={13} color="#14231C" />
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => addToCart(p.id)}
                    className="flex items-center justify-center gap-1 rounded-lg mt-2 py-1.5"
                    style={{ border: "1px solid #B8935B", color: "#B8935B", fontSize: 11.5, fontWeight: 600 }}
                  >
                    <Plus size={12} /> Add
                  </button>
                )}
              </div>
            ))}
          </div>
          {filtered.length === 0 && (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <span style={{ fontFamily: "'Fraunces', serif", fontSize: 15, color: "#F3ECDD" }}>
                Nothing here yet
              </span>
              <span style={{ fontSize: 11.5, color: "#8A9B8E", marginTop: 4 }}>
                Try another category or search term
              </span>
            </div>
          )}
        </div>
        </>
        )}

        {/* Bottom nav */}
        <div
          className="absolute bottom-0 left-0 right-0 flex items-center justify-around py-3"
          style={{ background: "#0F1D16", borderTop: "1px solid #2A3F32" }}
        >
          {[
            { icon: Home, label: "Home", key: "home", onClick: () => setActiveTab("home") },
            { icon: Grid3x3, label: "Categories", key: "categories", onClick: () => setActiveTab("home") },
            { icon: ShoppingBag, label: "Cart", key: "cart", onClick: () => setCartOpen(true) },
            { icon: User, label: "Profile", key: "profile", onClick: () => setActiveTab("profile") },
          ].map((item) => {
            const isActive = item.key === activeTab || (item.key === "categories" && activeTab === "home");
            return (
              <button key={item.key} onClick={item.onClick} className="flex flex-col items-center gap-1">
                <item.icon size={18} color={isActive ? "#B8935B" : "#5C6B60"} />
                <span style={{ fontSize: 9, color: isActive ? "#B8935B" : "#5C6B60", fontWeight: 600 }}>
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* Cart drawer */}
        {cartOpen && (
          <div className="absolute inset-0 flex flex-col justify-end" style={{ background: "rgba(0,0,0,0.5)" }}>
            <div
              className="rounded-t-3xl p-5 flex flex-col"
              style={{ background: "#14231C", maxHeight: "75%", border: "1px solid #2A3F32" }}
            >
              {checkoutState === "placed" ? (
                <div className="flex flex-col items-center py-10 text-center">
                  <div
                    className="flex items-center justify-center rounded-full mb-4"
                    style={{ width: 56, height: 56, background: "#7C947322", border: "1.5px solid #7C9473" }}
                  >
                    <Check size={26} color="#7C9473" />
                  </div>
                  <span style={{ fontFamily: "'Fraunces', serif", fontSize: 17, color: "#F3ECDD", fontWeight: 600 }}>
                    Order placed
                  </span>
                  <span style={{ fontSize: 12, color: "#8A9B8E", marginTop: 4 }}>
                    Saved to your order history
                  </span>
                </div>
              ) : (
              <>
              <div className="flex items-center justify-between mb-4">
                <span style={{ fontFamily: "'Fraunces', serif", fontSize: 18, color: "#F3ECDD", fontWeight: 600 }}>
                  Your basket
                </span>
                <button onClick={() => setCartOpen(false)}>
                  <X size={20} color="#C9C0A8" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto space-y-3 mb-4">
                {Object.keys(cart).length === 0 && (
                  <span style={{ fontSize: 12.5, color: "#8A9B8E" }}>Your basket is empty.</span>
                )}
                {Object.entries(cart).map(([id, qty]) => {
                  const p = PRODUCTS.find((p) => p.id === Number(id));
                  if (!p) return null;
                  return (
                    <div key={id} className="flex items-center justify-between">
                      <div className="flex flex-col">
                        <span style={{ fontSize: 13, color: "#F3ECDD", fontFamily: "'Fraunces', serif" }}>{p.name}</span>
                        <span style={{ fontSize: 10.5, color: "#8A9B8E" }}>{p.brand}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="flex items-center gap-2 rounded-lg px-1.5 py-1" style={{ background: "#1E3229" }}>
                          <button onClick={() => removeFromCart(Number(id))}>
                            <Minus size={12} color="#C9C0A8" />
                          </button>
                          <span style={{ fontSize: 11.5, color: "#F3ECDD" }}>{qty}</span>
                          <button onClick={() => addToCart(Number(id))}>
                            <Plus size={12} color="#C9C0A8" />
                          </button>
                        </div>
                        <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 12.5, color: "#F3ECDD", width: 52, textAlign: "right" }}>
                          ₹{p.price * qty}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center justify-between mb-3 pt-3" style={{ borderTop: "1px solid #2A3F32" }}>
                <span style={{ fontSize: 13, color: "#C9C0A8" }}>Total</span>
                <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 16, color: "#F3ECDD", fontWeight: 600 }}>
                  ₹{cartTotal}
                </span>
              </div>
              <button
                onClick={placeOrder}
                disabled={Object.keys(cart).length === 0 || checkoutState === "placing"}
                className="flex items-center justify-center gap-2 rounded-xl py-3"
                style={{
                  background: "#B8935B",
                  color: "#14231C",
                  fontWeight: 700,
                  fontSize: 13.5,
                  opacity: Object.keys(cart).length === 0 || checkoutState === "placing" ? 0.6 : 1,
                }}
              >
                {checkoutState === "placing" ? (
                  <><Loader2 size={15} className="animate-spin" /> Placing order...</>
                ) : (
                  <>Checkout <ChevronRight size={15} /></>
                )}
              </button>
              </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
