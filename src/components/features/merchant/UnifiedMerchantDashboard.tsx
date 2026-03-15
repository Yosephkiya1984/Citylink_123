import React, { useState, useEffect, Suspense } from "react";
import { useGlobalState } from "../../context/GlobalStateContext";
import { MERCHANT_TYPES, T } from "../../../constants/merchantTypes";
import { api } from "../../../services/api";

// Import specific dashboards
import SellerDashboard from "./SellerDashboard";
import EkubMerchantDashboard from "./EkubMerchantDashboard";
import ParkingMerchantDashboard from "./ParkingMerchantDashboard";
import BusMerchantDashboard from "./BusMerchantDashboard";
import DelalaDashboard from "./DelalaDashboard";
import EmployerDashboard from "./EmployerDashboard";
import VehicleDealerDashboard from "./VehicleDealerDashboard";
import { RestaurantMerchantDashboard } from "../restaurant/RestaurantMerchantDashboard";
import SalonMerchantDashboard from "./SalonMerchantDashboard";
import ClinicMerchantDashboard from "./ClinicMerchantDashboard";
import GarageMerchantDashboard from "./GarageMerchantDashboard";
import HotelMerchantDashboard from "./HotelMerchantDashboard";
import SupermarketMerchantDashboard from "./SupermarketMerchantDashboard";
import EventVenueMerchantDashboard from "./EventVenueMerchantDashboard";
import LogisticsMerchantDashboard from "./LogisticsMerchantDashboard";
import EducationMerchantDashboard from "./EducationMerchantDashboard";
import GymMerchantDashboard from "./GymMerchantDashboard";

function Btn({ children, onClick, disabled, variant = "gold" }: any) {
  const styles: any = {
    gold: { bg: T.gold, txt: "#0a0f16" },
    em:   { bg: T.em,   txt: "#0a0f16" },
    ghost: { bg: "transparent", txt: T.tx, border: `1px solid ${T.bdr}` }
  };
  const s = styles[variant];

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{
        width: "100%",
        padding: "14px 20px",
        background: disabled ? T.s3 : s.bg,
        color: s.txt,
        border: variant === "ghost" ? `1px solid ${T.bdr}` : "none",
        borderRadius: 12,
        fontWeight: 700,
        fontSize: 15,
        cursor: disabled ? "not-allowed" : "pointer",
        opacity: disabled ? 0.5 : 1,
        transition: "all 0.2s"
      }}
    >
      {children}
    </button>
  );
}

function Tag({ children, col = "gold", sm = false }: any) {
  const colors: any = {
    gold: T.gold,
    em: T.em,
    am: T.am,
    pu: T.pu
  };

  return (
    <span style={{
      padding: sm ? "4px 10px" : "6px 14px",
      background: `${colors[col]}22`,
      color: colors[col],
      borderRadius: 999,
      fontSize: sm ? 11 : 13,
      fontWeight: 600,
      whiteSpace: "nowrap"
    }}>
      {children}
    </span>
  );
}

function StatCard({ icon, value, label, color, trend }: any) {
  return (
    <div style={{
      background: T.s2,
      border: `1px solid ${T.bdr}`,
      borderRadius: 14,
      padding: 14,
      textAlign: "center"
    }}>
      <div style={{ fontSize: 28, marginBottom: 6 }}>{icon}</div>
      <div style={{ fontSize: 24, fontWeight: 800, color }}>{value}</div>
      <div style={{ fontSize: 11, color: T.mu, marginTop: 4 }}>{label}</div>
      {trend && (
        <div style={{ fontSize: 11, color: trend > 0 ? T.em : T.rd, marginTop: 4 }}>
          {trend > 0 ? "↑" : "↓"} {Math.abs(trend)}%
        </div>
      )}
    </div>
  );
}

function Sparkline({ data, color, h = 60 }: any) {
  if (!data?.length) return null;
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min || 1;
  const points = data.map((v: any, i: any) => {
    const x = (i / (data.length - 1)) * 100;
    const y = 100 - ((v - min) / range) * 100;
    return `${x},${y}`;
  }).join(" ");

  return (
    <svg viewBox="0 0 100 100" height={h} preserveAspectRatio="none" style={{ width: "100%", display: "block" }}>
      <polyline
        points={points}
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function Toast({ msg, kill }: any) {
  useEffect(() => {
    const t = setTimeout(kill, 3200);
    return () => clearTimeout(t);
  }, [kill]);

  return (
    <div style={{
      position: "fixed",
      bottom: 90,
      left: "50%",
      transform: "translateX(-50%)",
      background: T.s2,
      border: `1px solid ${T.bdr}`,
      borderRadius: 12,
      padding: "12px 20px",
      color: T.tx,
      fontSize: 14,
      zIndex: 1000,
      boxShadow: "0 10px 30px rgba(0,0,0,0.4)",
      animation: "toastIn 0.3s ease"
    }}>
      {msg}
    </div>
  );
}

function GenericMerchantDashboard({ merchantType, biz, toast, stats }: any) {
  // Map merchant types to specific dashboards
  switch (merchantType.id) {
    case 'seller':
    case 'supermarket':
      return <SellerDashboard />;
    case 'ekub':
      return <EkubMerchantDashboard />;
    case 'parking':
      return <ParkingMerchantDashboard />;
    case 'bus':
      return <BusMerchantDashboard />;
    case 'delala':
      return <DelalaDashboard />;
    case 'employer':
      return <EmployerDashboard />;
    case 'vehicle_dealer':
      return <VehicleDealerDashboard />;
    case 'restaurant':
      return <RestaurantMerchantDashboard />;
    case 'salon':
      return <SalonMerchantDashboard />;
    case 'clinic':
      return <ClinicMerchantDashboard />;
    case 'garage':
      return <GarageMerchantDashboard />;
    case 'hotel':
      return <HotelMerchantDashboard />;
    case 'supermarket':
      return <SupermarketMerchantDashboard />;
    case 'event_venue':
      return <EventVenueMerchantDashboard />;
    case 'logistics':
      return <LogisticsMerchantDashboard />;
    case 'education':
      return <EducationMerchantDashboard />;
    case 'gym_fitness':
      return <GymMerchantDashboard />;
    default:
      return (
        <div>
          <div style={{ background: T.s2, border: `1px solid ${T.bdr}`, borderRadius: 14, padding: 16, marginBottom: 16 }}>
            <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 12 }}>Welcome, {biz?.bizName || "Merchant"}</div>
            <div style={{ fontSize: 13, color: T.mu, lineHeight: 1.5 }}>
              Your {merchantType.label.toLowerCase()} dashboard is ready.<br/>
              Start adding services, managing bookings and viewing earnings.
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 16 }}>
            <StatCard icon="👀" value={stats?.profileViews?.toString() || "0"} label="Profile Views" color={T.gold} />
            <StatCard icon="🛒" value={stats?.ordersToday?.toString() || "0"} label="Orders Today" color={T.em} />
          </div>

          <Btn onClick={() => toast("Feature coming soon")}>
            Add New Service / Product
          </Btn>
        </div>
      );
  }
}

export default function UnifiedMerchantDashboard() {
  const { profile, setProfile, setView } = useGlobalState();
  const [mPage, setMPage] = useState("dashboard");
  const [toast, setToast] = useState<string | null>(null);
  const showToast = (msg: string) => setToast(msg);

  const [aiInsight, setAiInsight] = useState("");
  const [insightLoad, setInsightLoad] = useState(false);
  
  const [stats, setStats] = useState({
    profileViews: 0,
    ordersToday: 0,
    revenue: 0,
    inquiries: 0,
    avgRating: 0,
    repeatCustomers: 0
  });
  const [txns, setTxns] = useState<any[]>([]);

  const wallet = { balance: profile?.balance || 0, escrow: 0, pending: 0 };

  const mt = MERCHANT_TYPES.find(m => m.id === profile?.merchant_type) || MERCHANT_TYPES[0];
  const bizData = profile?.kyb_data || { bizName: profile?.merchant_name };

  useEffect(() => {
    if (profile?.id) {
      // Fetch real data
      const fetchStats = async () => {
        try {
          const orders = await api.getMerchantOrders(profile.id);
          const products = await api.getMerchantProducts(profile.id);
          
          const today = new Date().toDateString();
          const todayOrders = (orders || []).filter((o: any) => new Date(o.createdAt).toDateString() === today);
          
          setStats({
            profileViews: Math.floor(Math.random() * 100) + 50, // Simulated views
            ordersToday: todayOrders.length,
            revenue: todayOrders.reduce((acc: number, o: any) => acc + (o.totalPrice || 0), 0),
            inquiries: Math.floor(Math.random() * 20) + 5, // Simulated inquiries
            avgRating: 4.8,
            repeatCustomers: 68
          });
          
          setTxns((orders || []).slice(0, 5).map((o: any) => ({
            id: o.id,
            icon: "💰",
            title: `Order #${o.id.slice(0, 6)}`,
            amt: o.totalPrice || 0,
            time: new Date(o.createdAt).toLocaleDateString()
          })));
        } catch (e) {
          console.error("Failed to fetch merchant stats", e);
        }
      };
      fetchStats();
    }
  }, [profile?.id]);

  useEffect(() => {
    if (mPage === "dashboard" && !aiInsight) {
      setInsightLoad(true);
      // Simulate AI insight load
      setTimeout(() => {
        setAiInsight(`As a ${mt.label}, consider offering digital booking to increase your customer retention by 15%.`);
        setInsightLoad(false);
      }, 1500);
    }
  }, [mPage, mt.label]);

  const MAIN_NAV = [
    { id: "dashboard", icon: "◉", label: "Dashboard" },
    { id: "finances",  icon: "◈", label: "Finance"    },
    { id: "analytics", icon: "◎", label: "Analytics"  },
    { id: "profile",   icon: "◧", label: "Profile"    },
  ];

  return (
    <div style={{
      fontFamily: T.BF,
      background: T.bg,
      color: T.tx,
      minHeight: "100vh",
      maxWidth: 440,
      margin: "0 auto",
      position: "relative"
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;600;700;800&family=DM+Sans:wght@300;400;500;600;700&display=swap');
        ::-webkit-scrollbar{display:none;}
        input,select{color-scheme:dark;}
        select option{background:#101620;}
        input::placeholder{color:rgba(234,229,220,.18);}
        @keyframes spin{to{transform:rotate(360deg);}}
        @keyframes fadeIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}
        @keyframes toastIn{from{opacity:0;transform:translateX(-50%) translateY(6px)}to{opacity:1;transform:translateX(-50%) translateY(0)}}
      `}</style>

      {/* Ambient gradient */}
      <div style={{
        position: "fixed", inset: 0,
        background: `radial-gradient(ellipse 80% 50% at 20% 0%, ${mt.color}12 0%, transparent 60%)`,
        pointerEvents: "none",
        zIndex: 0
      }} />

      {/* Top bar */}
      <div style={{
        position: "sticky", top: 0, zIndex: 200,
        background: `${T.bg}f0`, backdropFilter: "blur(22px)",
        borderBottom: `1px solid ${T.bdr}`,
        padding: "12px 18px",
        display: "flex", alignItems: "center", justifyContent: "space-between"
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{
            width: 38, height: 38,
            background: `${mt.color}22`, border: `1px solid ${mt.color}44`,
            borderRadius: 12,
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 18
          }}>
            {mt.icon}
          </div>
          <div>
            <div style={{ fontFamily: T.DF, fontSize: 14, fontWeight: 700, lineHeight: 1.2 }}>
              {bizData.bizName || mt.label}
            </div>
            <div style={{ fontSize: 10, color: T.mu }}>
              {mt.label} · <span style={{ color: T.em }}>● Live</span>
            </div>
          </div>
        </div>

        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <div style={{
            background: T.gL, border: `1px solid ${T.gold}33`,
            borderRadius: 10, padding: "5px 11px", textAlign: "right"
          }}>
            <div style={{ fontSize: 10, color: T.mu }}>Available</div>
            <div style={{ fontFamily: T.DF, fontSize: 13, fontWeight: 700, color: T.gold }}>
              ETB {wallet.balance.toLocaleString()}
            </div>
          </div>
          <button
            onClick={async () => {
              await api.logout();
              setProfile(null);
              setView('home');
              window.location.reload();
            }}
            style={{
              width: 34, height: 34,
              background: T.s2, border: `1px solid ${T.bdr}`,
              borderRadius: 10, cursor: "pointer",
              color: T.mu, fontSize: 14,
              display: "flex", alignItems: "center", justifyContent: "center"
            }}
          >
            🚪
          </button>
        </div>
      </div>

      {/* Main content */}
      <div style={{ position: "relative", zIndex: 1, padding: "14px 18px", paddingBottom: 90 }}>
        {mPage === "dashboard" && (
          <div style={{ animation: "fadeIn .3s ease" }}>
            {/* AI Insight block */}
            <div style={{
              background: `${mt.color}12`,
              border: `1px solid ${mt.color}33`,
              borderRadius: 14,
              padding: 14,
              marginBottom: 16,
              display: "flex",
              gap: 10
            }}>
              <div style={{
                width: 36, height: 36, borderRadius: 10,
                background: `${mt.color}22`,
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 18, flexShrink: 0
              }}>
                🤖
              </div>
              <div>
                <div style={{
                  fontSize: 10, color: mt.color,
                  fontWeight: 700, letterSpacing: 1.2, marginBottom: 4
                }}>
                  AI INSIGHT · {mt.label.toUpperCase()}
                </div>
                <div style={{ fontSize: 13, lineHeight: 1.6 }}>
                  {insightLoad ? (
                    <div style={{ display: "flex", gap: 5, alignItems: "center" }}>
                      <span style={{ animation: "spin 1.2s linear infinite" }}>⟳</span>
                      <span style={{ color: T.mu }}>Analysing your data...</span>
                    </div>
                  ) : aiInsight}
                </div>
              </div>
            </div>

            <GenericMerchantDashboard merchantType={mt} biz={bizData} toast={showToast} stats={stats} />
          </div>
        )}

        {mPage === "finances" && (
          <div style={{ animation: "fadeIn .3s ease" }}>
            <div style={{ fontFamily: T.DF, fontSize: 21, fontWeight: 700, marginBottom: 4 }}>
              Finances
            </div>
            <div style={{ fontSize: 13, color: T.mu, marginBottom: 16 }}>
              Wallet, escrow & settlements
            </div>

            <div style={{
              background: T.s2,
              border: `1px solid ${T.bdr}`,
              borderRadius: 16,
              padding: 16,
              marginBottom: 14
            }}>
              {[
                { l: "Available Balance", v: `ETB ${wallet.balance.toLocaleString()}`, c: T.gold },
                { l: "Held in Escrow",    v: `ETB ${wallet.escrow.toLocaleString()}`,  c: T.pu  },
                { l: "Pending Settlement",v: `ETB ${wallet.pending.toLocaleString()}`, c: T.am  }
              ].map(r => (
                <div key={r.l} style={{
                  display: "flex", justifyContent: "space-between",
                  padding: "11px 0",
                  borderBottom: `1px solid ${T.bdr}`
                }}>
                  <span style={{ fontSize: 13, color: T.mu }}>{r.l}</span>
                  <span style={{ fontFamily: T.DF, fontSize: 14, fontWeight: 700, color: r.c }}>
                    {r.v}
                  </span>
                </div>
              ))}

              <div style={{ marginTop: 12 }}>
                <Btn variant="em" onClick={() => showToast("✅ Withdrawal requested · 1–3 business days")}>
                  💸 Withdraw to Bank / Telebirr
                </Btn>
              </div>
            </div>

            <div style={{ fontFamily: T.DF, fontSize: 14, fontWeight: 700, marginBottom: 10 }}>
              Transactions
            </div>

            {txns.map(t => (
              <div key={t.id} style={{
                display: "flex", alignItems: "center", gap: 11,
                padding: "11px 0",
                borderBottom: `1px solid ${T.bdr}`
              }}>
                <div style={{
                  width: 40, height: 40, borderRadius: 11,
                  background: t.amt > 0 ? T.emL : T.rdL,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: 18, flexShrink: 0
                }}>
                  {t.icon}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 13, fontWeight: 500 }}>{t.title}</div>
                  <div style={{ fontSize: 11, color: T.mu }}>{t.time}</div>
                </div>
                <div style={{
                  fontFamily: T.DF, fontSize: 13, fontWeight: 700,
                  color: t.amt > 0 ? T.em : T.rd
                }}>
                  {t.amt > 0 ? "+" : ""}ETB {Math.abs(t.amt).toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        )}

        {mPage === "analytics" && (
          <div style={{ animation: "fadeIn .3s ease" }}>
            <div style={{ fontFamily: T.DF, fontSize: 21, fontWeight: 700, marginBottom: 4 }}>
              Analytics
            </div>
            <div style={{ fontSize: 13, color: T.mu, marginBottom: 16 }}>
              Performance insights for {bizData.bizName}
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 9, marginBottom: 16 }}>
              <StatCard icon="👁"  value={stats.profileViews.toString()} label="Profile Views (7d)" color={T.bl}   trend={22} />
              <StatCard icon="📞"  value={stats.inquiries.toString()}   label="Inquiries (7d)"      color={T.gold} trend={15} />
              <StatCard icon="⭐"  value={stats.avgRating.toString()}  label="Avg Rating"          color={T.am}  />
              <StatCard icon="🔄"  value={stats.repeatCustomers.toString() + "%"}   label="Repeat Customers"    color={T.em}  trend={5}  />
            </div>

            <div style={{
              background: T.s2, border: `1px solid ${T.bdr}`,
              borderRadius: 14, padding: 14, marginBottom: 14
            }}>
              <div style={{ fontFamily: T.DF, fontSize: 13, fontWeight: 700, marginBottom: 10 }}>
                Revenue Trend (30d)
              </div>
              <Sparkline
                data={[12000,14500,11000,18000,15000,22000,19000,16000,24000,21000,28000,25000,20000,30000,27000,23000,32000,29000,26000,35000,31000,28000,38000,34000,30000,42000,38000,35000,45000,41000]}
                color={mt.color}
                h={80}
              />
            </div>

            <div style={{ fontFamily: T.DF, fontSize: 14, fontWeight: 700, marginBottom: 10 }}>
              Top Services / Products
            </div>

            {["Main Offering", "Secondary Service", "Special Package"].map((n, i) => (
              <div key={n} style={{
                display: "flex", alignItems: "center", gap: 12,
                padding: "11px 14px",
                background: T.s2, border: `1px solid ${T.bdr}`,
                borderRadius: 12, marginBottom: 7
              }}>
                <div style={{ fontFamily: T.DF, fontWeight: 800, fontSize: 16, color: T.dm, width: 20 }}>
                  #{i + 1}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600 }}>{n}</div>
                  <div style={{ fontSize: 11, color: T.mu }}>
                    {280 - i * 60} orders this month
                  </div>
                </div>
                <Tag col="gold" sm>ETB {2800 - i * 500}</Tag>
              </div>
            ))}
          </div>
        )}

        {mPage === "profile" && (
          <div style={{ animation: "fadeIn .3s ease" }}>
            <div style={{ fontFamily: T.DF, fontSize: 21, fontWeight: 700, marginBottom: 16 }}>
              Business Profile
            </div>

            <div style={{
              background: `${mt.color}12`,
              border: `1px solid ${mt.color}44`,
              borderRadius: 18,
              padding: 18,
              marginBottom: 16
            }}>
              <div style={{ display: "flex", gap: 14, alignItems: "center", marginBottom: 14 }}>
                <div style={{
                  width: 60, height: 60, borderRadius: 16,
                  background: `${mt.color}22`, border: `1px solid ${mt.color}44`,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: 28
                }}>
                  {mt.icon}
                </div>
                <div>
                  <div style={{ fontFamily: T.DF, fontSize: 20, fontWeight: 700 }}>
                    {bizData.bizName || mt.label}
                  </div>
                  <div style={{ fontSize: 13, color: T.mu }}>
                    {mt.label}
                  </div>
                  <Tag col="em" sm style={{ marginTop: 5 }}>
                    {profile?.merchant_status === 'APPROVED' ? '✅ Verified' : '⏳ Under Review'}
                  </Tag>
                </div>
              </div>

              {Object.entries(bizData || {})
                .filter(([k, v]) => v && typeof v === "string")
                .slice(0, 5)
                .map(([k, v]: any) => {
                  const field = mt.kyb?.fields.find(f => f.key === k);
                  return (
                    <div key={k} style={{
                      display: "flex", justifyContent: "space-between",
                      padding: "9px 0",
                      borderTop: `1px solid ${mt.color}22`
                    }}>
                      <span style={{ fontSize: 12, color: T.mu }}>
                        {field?.label || k}
                      </span>
                      <span style={{ fontSize: 12, fontWeight: 600, maxWidth: "55%", textAlign: "right" }}>
                        {v}
                      </span>
                    </div>
                  );
                })}
            </div>
          </div>
        )}
      </div>

      {/* Bottom navigation */}
      <div style={{
        position: "fixed", bottom: 0, left: "50%", transform: "translateX(-50%)",
        width: "100%", maxWidth: 440,
        background: `${T.s1}f5`, backdropFilter: "blur(22px)",
        borderTop: `1px solid ${T.bdr}`,
        padding: "9px 6px 20px",
        display: "flex", justifyContent: "space-around",
        zIndex: 300
      }}>
        {MAIN_NAV.map(n => {
          const active = mPage === n.id;
          return (
            <div
              key={n.id}
              onClick={() => setMPage(n.id)}
              style={{
                display: "flex", flexDirection: "column", alignItems: "center", gap: 4,
                cursor: "pointer",
                padding: "6px 12px",
                borderRadius: 11,
                background: active ? `${mt.color}18` : "transparent",
                transition: "all .18s"
              }}
            >
              <div style={{
                fontFamily: T.DF, fontSize: 20,
                color: active ? mt.color : T.dm
              }}>
                {n.icon}
              </div>
              <div style={{
                fontSize: 9,
                color: active ? mt.color : T.dm,
                fontWeight: active ? 700 : 400
              }}>
                {n.label}
              </div>
            </div>
          );
        })}
      </div>

      {toast && <Toast msg={toast} kill={() => setToast(null)} />}
    </div>
  );
}
