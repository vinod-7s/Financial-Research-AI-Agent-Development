import { type ReactNode, useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { api } from "@/utils/api";

const NAV = [
  { href: "/",                    icon: "⬛", label: "Dashboard" },
  { href: "/stocks",              icon: "📊", label: "Stock Analysis" },
  { href: "/options",             icon: "🎯", label: "Options" },
  { href: "/futures",             icon: "⚡", label: "Futures" },
  { href: "/bonds",               icon: "🏦", label: "Bonds" },
  { href: "/economic-indicators", icon: "🌐", label: "Economic Data" },
  { href: "/compare",             icon: "⚖️",  label: "Compare" },
  { href: "/portfolio",           icon: "💼", label: "Portfolio" },
  { href: "/watchlist",           icon: "👁️",  label: "Watchlist" },
  { href: "/sectors",             icon: "🏭", label: "Sectors" },
  { href: "/calculators",         icon: "🧮", label: "Calculators" },
  { href: "/wellness",            icon: "💯", label: "Wellness" },
  { href: "/brokers",             icon: "🔗", label: "Broker selection" },
  { href: "/chat",                icon: "🤖", label: "AI Assistant" },
];

export default function Layout({ children, title }: { children: ReactNode; title?: string }) {
  const [location] = useLocation();
  const [marketStatus, setMarketStatus] = useState<any>(null);
  const [sideOpen, setSideOpen] = useState(false);

  useEffect(() => {
    api.marketStatus().then(setMarketStatus).catch(() => {});
  }, []);

  return (
    <div style={{ display: "flex", height: "100vh", overflow: "hidden", background: "var(--bg-deep)" }}>
      {sideOpen && (
        <div
          onClick={() => setSideOpen(false)}
          style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", zIndex: 40 }}
        />
      )}

      <aside style={{
        width: 220, flexShrink: 0,
        background: "var(--bg-base)",
        borderRight: "1px solid var(--border)",
        display: "flex", flexDirection: "column",
        transition: "transform 0.25s",
      }}>
        <div style={{ padding: "20px 20px 16px", borderBottom: "1px solid var(--border)" }}>
          <div style={{ fontSize: "1.5rem", fontWeight: 800, color: "var(--gold)", letterSpacing: "-0.5px" }}>
            Artha
          </div>
          <div style={{ fontSize: "0.6rem", color: "var(--text-3)", textTransform: "uppercase", letterSpacing: "0.1em", marginTop: 2 }}>
            Financial Research AI
          </div>
        </div>

        {marketStatus && (
          <div style={{ padding: "10px 16px", borderBottom: "1px solid var(--border)" }}>
            <div style={{
              display: "flex", alignItems: "center", gap: 6,
              background: marketStatus.market_open ? "#14532d22" : "#7f1d1d22",
              border: `1px solid ${marketStatus.market_open ? "#14532d" : "#7f1d1d"}`,
              borderRadius: 6, padding: "5px 10px",
            }}>
              <span style={{ width: 7, height: 7, borderRadius: "50%", flexShrink: 0, background: marketStatus.market_open ? "var(--green)" : "var(--red)" }} />
              <span style={{ fontSize: "0.7rem", color: marketStatus.market_open ? "var(--green)" : "var(--red)", fontWeight: 600 }}>
                Market {marketStatus.market_open ? "Open" : "Closed"}
              </span>
            </div>
          </div>
        )}

        <nav style={{ flex: 1, padding: "10px 8px", overflowY: "auto" }}>
          {NAV.map(({ href, icon, label }) => {
            const active = location === href;
            return (
              <Link key={href} href={href}>
                <div style={{
                  display: "flex", alignItems: "center", gap: 10,
                  padding: "8px 12px", borderRadius: 8, marginBottom: 2,
                  background: active ? "var(--bg-hover)" : "transparent",
                  borderLeft: `2px solid ${active ? "var(--gold)" : "transparent"}`,
                  color: active ? "var(--text-1)" : "var(--text-3)",
                  fontSize: "0.875rem", fontWeight: active ? 600 : 400,
                  transition: "all 0.15s", cursor: "pointer",
                }}>
                  <span style={{ fontSize: "1rem", width: 18, textAlign: "center" }}>{icon}</span>
                  {label}
                </div>
              </Link>
            );
          })}
        </nav>

        <div style={{ padding: "12px 16px", borderTop: "1px solid var(--border)" }}>
          <div style={{ fontSize: "0.65rem", color: "var(--text-3)", lineHeight: 1.5 }}>
            Public research · broker accounts require sign-in · not investment advice
          </div>
        </div>
      </aside>

      <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
        <header style={{
          height: 54, background: "var(--bg-base)", borderBottom: "1px solid var(--border)",
          display: "flex", alignItems: "center", padding: "0 24px", gap: 12, flexShrink: 0,
        }}>
          <div style={{ flex: 1, fontSize: "1rem", fontWeight: 600, color: "var(--text-1)" }}>
            {title || NAV.find(n => n.href === location)?.label || "Dashboard"}
          </div>
          {marketStatus && (
            <div style={{ fontSize: "0.75rem", color: "var(--text-3)" }}>
              {marketStatus.current_ist}
            </div>
          )}
          <span style={{ fontSize: "0.72rem", color: "var(--gold)", fontWeight: 600 }}>
            Public demo
          </span>
        </header>

        <main style={{ flex: 1, overflowY: "auto", padding: "24px" }}>
          {children}
        </main>
      </div>
    </div>
  );
}
