import { useEffect, useState } from "react";
import Layout from "@/components/Layout";
import { api } from "@/utils/api";

type Account = { id: string; email: string };
type Broker = { name: string; market: string; docsUrl: string };
type UpstoxStatus = Awaited<ReturnType<typeof api.brokerUpstoxStatus>>;

const BROKERS: Broker[] = [
  { name: "Zerodha", market: "Indian stocks", docsUrl: "https://kite.trade/docs/connect/v3/" },
  { name: "Upstox", market: "Indian stocks", docsUrl: "https://upstox.com/developer/api-documentation/" },
  { name: "Angel One", market: "Indian stocks", docsUrl: "https://smartapi.angelbroking.com/docs" },
  { name: "ICICI Direct", market: "Indian stocks", docsUrl: "https://api.icicidirect.com/apiuser/login" },
  { name: "HDFC Securities", market: "Indian stocks", docsUrl: "https://www.hdfcsec.com/" },
  { name: "Kotak Neo", market: "Indian stocks", docsUrl: "https://developers.kotakneo.com/" },
  { name: "5paisa", market: "Indian stocks", docsUrl: "https://dev-openapi.5paisa.com/" },
  { name: "Fyers", market: "Indian stocks", docsUrl: "https://myapi.fyers.in/docs/" },
  { name: "Dhan", market: "Indian stocks", docsUrl: "https://dhanhq.co/docs/" },
  { name: "Binance", market: "Cryptocurrency", docsUrl: "https://developers.binance.com/docs/" },
  { name: "WazirX", market: "Cryptocurrency", docsUrl: "https://docs.wazirx.com/" },
  { name: "Delta Exchange", market: "Crypto derivatives", docsUrl: "https://docs.delta.exchange/" },
  { name: "Vantage", market: "Forex / CFDs", docsUrl: "https://www.vantagemarkets.com/" },
  { name: "Exness", market: "Forex / CFDs", docsUrl: "https://www.exness.com/" },
  { name: "XM", market: "Forex / CFDs", docsUrl: "https://www.xm.com/" },
];

function messageFromError(error: unknown): string {
  return error instanceof Error ? error.message : "The request failed. Please try again.";
}

export default function Brokers() {
  const [account, setAccount] = useState<Account | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [mode, setMode] = useState<"login" | "register" | "forgot">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [selectedBroker, setSelectedBroker] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [upstoxStatus, setUpstoxStatus] = useState<UpstoxStatus | null>(null);
  const [upstoxLoading, setUpstoxLoading] = useState(false);
  const [upstoxError, setUpstoxError] = useState("");

  useEffect(() => {
    let active = true;
    async function loadAccount() {
      const params = new URLSearchParams(window.location.search);
      const verifyToken = params.get("verify");
      const passwordToken = params.get("reset");
      const upstoxResult = params.get("upstox");
      if (passwordToken) setResetToken(passwordToken);
      if (upstoxResult) setSelectedBroker("Upstox");
      if (upstoxResult === "connected") {
        setNotice("Upstox account connected securely.");
        window.history.replaceState({}, "", window.location.pathname);
      } else if (upstoxResult === "failed") {
        setError("Upstox authorization failed or expired. Please try connecting again.");
        window.history.replaceState({}, "", window.location.pathname);
      }

      try {
        if (verifyToken) {
          await api.authVerify(verifyToken);
          if (!active) return;
          window.history.replaceState({}, "", window.location.pathname);
        }
        const user = await api.authMe();
        if (active) {
          setAccount(user);
          if (verifyToken) setNotice("Email verified. You are signed in.");
        }
      } catch (requestError) {
        if (!active) return;
        const text = messageFromError(requestError);
        if (text !== "Sign in to continue." || verifyToken) setError(text);
      } finally {
        if (active) setAuthLoading(false);
      }
    }

    void loadAccount();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!account) {
      setUpstoxStatus(null);
      return;
    }

    let active = true;
    setUpstoxLoading(true);
    setUpstoxError("");
    api.brokerUpstoxStatus()
      .then((status) => {
        if (active) setUpstoxStatus(status);
      })
      .catch((requestError: unknown) => {
        if (active) setUpstoxError(messageFromError(requestError));
      })
      .finally(() => {
        if (active) setUpstoxLoading(false);
      });

    return () => { active = false; };
  }, [account]);

  async function submitAuth(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (mode === "register") {
        const result = await api.authRegister(email, password);
        setNotice(result.message);
      } else if (mode === "forgot") {
        const result = await api.authForgotPassword(email);
        setNotice(result.message);
      } else {
        await api.authLogin(email, password);
        setAccount(await api.authMe());
        setPassword("");
      }
    } catch (requestError) {
      setError(messageFromError(requestError));
    } finally {
      setBusy(false);
    }
  }

  async function resetPassword(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await api.authResetPassword(resetToken, password);
      setNotice(result.message);
      setResetToken("");
      setPassword("");
      setMode("login");
      window.history.replaceState({}, "", window.location.pathname);
    } catch (requestError) {
      setError(messageFromError(requestError));
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    setBusy(true);
    setError("");
    try {
      await api.authLogout();
      setAccount(null);
      setNotice("Signed out.");
    } catch (requestError) {
      setError(messageFromError(requestError));
    } finally {
      setBusy(false);
    }
  }

  async function connectUpstox() {
    setBusy(true);
    setUpstoxError("");
    try {
      const result = await api.brokerUpstoxConnect();
      window.location.assign(result.authorization_url);
    } catch (requestError) {
      setUpstoxError(messageFromError(requestError));
      setBusy(false);
    }
  }

  async function disconnectUpstox() {
    setBusy(true);
    setUpstoxError("");
    try {
      const result = await api.brokerUpstoxDisconnect();
      setNotice(result.message);
      setUpstoxStatus(await api.brokerUpstoxStatus());
    } catch (requestError) {
      setUpstoxError(messageFromError(requestError));
    } finally {
      setBusy(false);
    }
  }

  const selected = BROKERS.find((broker) => broker.name === selectedBroker);

  return (
    <Layout title="Broker selection">
      <div style={{ maxWidth: 900 }}>
        <div className="card" style={{ padding: 20, marginBottom: 20, borderColor: "#78350f66" }}>
          <div className="section-title">Live trading is not enabled yet</div>
          <p style={{ color: "var(--text-2)", lineHeight: 1.6, marginBottom: 0 }}>
            Upstox account authorization is available. Live orders are disabled, and the other
            providers are not connected yet. Do not enter broker passwords, API keys, or trading
            codes in this app.
          </p>
        </div>

        <div className="card" style={{ padding: 20, marginBottom: 20 }}>
          <div className="section-title" style={{ marginBottom: 12 }}>Choose a brokerage</div>
          <label className="label" htmlFor="broker-select">Provider</label>
          <select
            id="broker-select"
            className="input"
            value={selectedBroker}
            onChange={(event) => setSelectedBroker(event.target.value)}
            style={{ maxWidth: 420 }}
          >
            <option value="">Select a provider</option>
            {BROKERS.map((broker) => (
              <option key={broker.name} value={broker.name}>
                {broker.name} · {broker.market}
              </option>
            ))}
          </select>
          {selected && (
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 16 }}>
              <div style={{ color: "var(--text-1)", fontWeight: 700 }}>{selected.name}</div>
              <span style={{ color: "var(--text-3)", fontSize: "0.8rem" }}>{selected.market}</span>
              <a
                href={selected.docsUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: "var(--gold)", fontSize: "0.8rem" }}
              >
                Official site / API docs ↗
              </a>
            </div>
          )}
        </div>

        {selectedBroker === "Upstox" && (
          <div className="card" style={{ padding: 20, marginBottom: 20 }}>
            <div className="section-title" style={{ marginBottom: 8 }}>Upstox connection</div>
            {!account ? (
              <p style={{ color: "var(--text-2)", marginBottom: 0 }}>
                Sign in to securely authorize your Upstox account.
              </p>
            ) : upstoxLoading ? (
              <div style={{ color: "var(--text-3)" }}>Checking Upstox connection…</div>
            ) : (
              <>
                <p style={{ color: "var(--text-2)", lineHeight: 1.6 }}>
                  {upstoxStatus?.connected
                    ? upstoxStatus.expired
                      ? `Connected account ${upstoxStatus.account}; its access token has expired. Reconnect to refresh authorization.`
                      : `Connected account ${upstoxStatus.account}.`
                    : "Authorize through Upstox. Artha stores the returned access token encrypted on the API server."}
                </p>
                <div style={{ color: "var(--text-3)", fontSize: "0.82rem", marginBottom: 12 }}>
                  {upstoxStatus
                    ? `Live orders are disabled. Configured per-order cap: ₹${upstoxStatus.max_order_value_inr.toLocaleString("en-IN")}.`
                    : "Live orders are disabled. The configured cap could not be loaded."}
                </div>
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                  <button
                    className="btn btn-gold"
                    onClick={connectUpstox}
                    disabled={busy || upstoxLoading}
                  >
                    {upstoxStatus?.connected ? "Reconnect Upstox" : "Connect Upstox"}
                  </button>
                  {upstoxStatus?.connected && (
                    <button
                      className="btn btn-ghost"
                      onClick={disconnectUpstox}
                      disabled={busy}
                    >
                      Disconnect
                    </button>
                  )}
                </div>
              </>
            )}
            {upstoxError && (
              <div role="alert" style={{ color: "var(--red)", fontSize: "0.82rem", marginTop: 12 }}>
                {upstoxError}
              </div>
            )}
          </div>
        )}

        {selectedBroker && selectedBroker !== "Upstox" && (
          <div className="card" style={{ padding: 20, marginBottom: 20, color: "var(--text-2)" }}>
            {selectedBroker} integration is not available yet. No credentials are collected or stored.
          </div>
        )}

        <div className="card" style={{ padding: 20 }}>
          {authLoading ? (
            <div style={{ color: "var(--text-3)" }}>Checking account…</div>
          ) : account ? (
            <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
              <div style={{ flex: 1 }}>
                <div className="section-title">Account</div>
                <div style={{ color: "var(--text-2)", marginTop: 6 }}>{account.email}</div>
                <div style={{ color: "var(--text-3)", fontSize: "0.78rem", marginTop: 6 }}>
                  Your account protects broker authorization data. Orders remain disabled.
                </div>
              </div>
              <button className="btn btn-ghost" onClick={signOut} disabled={busy}>
                Sign out
              </button>
            </div>
          ) : resetToken ? (
            <>
              <div className="section-title" style={{ marginBottom: 12 }}>Reset password</div>
              <form onSubmit={resetPassword} style={{ display: "flex", gap: 10, maxWidth: 600 }}>
                <input
                  className="input"
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  minLength={12}
                  maxLength={128}
                  autoComplete="new-password"
                  placeholder="New password (at least 12 characters)"
                  required
                />
                <button className="btn btn-gold" disabled={busy || password.length < 12}>
                  {busy ? "Saving…" : "Reset"}
                </button>
              </form>
            </>
          ) : (
            <>
              <div className="section-title" style={{ marginBottom: 12 }}>
                {mode === "register" ? "Create an account" : mode === "forgot" ? "Reset password" : "Sign in"}
              </div>
              <form onSubmit={submitAuth} style={{ display: "grid", gap: 10, maxWidth: 520 }}>
                <input
                  className="input"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  autoComplete="email"
                  placeholder="Email address"
                  required
                />
                {mode !== "forgot" && (
                  <input
                    className="input"
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    minLength={mode === "register" ? 12 : undefined}
                    maxLength={128}
                    autoComplete={mode === "register" ? "new-password" : "current-password"}
                    placeholder={mode === "register" ? "Password (at least 12 characters)" : "Password"}
                    required
                  />
                )}
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                  <button
                    className="btn btn-gold"
                    disabled={busy || (mode === "register" && password.length < 12)}
                  >
                    {busy ? "Please wait…" : mode === "register" ? "Create account" : mode === "forgot" ? "Send reset link" : "Sign in"}
                  </button>
                  {mode === "login" && (
                    <>
                      <button type="button" className="btn btn-ghost" onClick={() => setMode("register")}>
                        Create account
                      </button>
                      <button type="button" className="btn btn-ghost" onClick={() => setMode("forgot")}>
                        Forgot password?
                      </button>
                    </>
                  )}
                  {mode !== "login" && (
                    <button type="button" className="btn btn-ghost" onClick={() => setMode("login")}>
                      Back to sign in
                    </button>
                  )}
                </div>
              </form>
              {mode === "register" && (
                <div style={{ color: "var(--text-3)", fontSize: "0.78rem", marginTop: 10 }}>
                  If registration is available, check your email for verification instructions.
                  Existing users can sign in.
                </div>
              )}
            </>
          )}
          {notice && <div role="status" style={{ color: "var(--green)", fontSize: "0.82rem", marginTop: 12 }}>{notice}</div>}
          {error && <div role="alert" style={{ color: "var(--red)", fontSize: "0.82rem", marginTop: 12 }}>{error}</div>}
        </div>
      </div>
    </Layout>
  );
}
