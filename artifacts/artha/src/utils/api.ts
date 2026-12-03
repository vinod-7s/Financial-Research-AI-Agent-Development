const BASE = (import.meta.env.VITE_API_URL ?? "").replace(/\/+$/, "");

type WatchlistRecord = {
  id: number;
  symbol: string;
  exchange: string;
  added_at: string;
};

type PortfolioRecord = {
  id: number;
  symbol: string;
  quantity: number;
  buy_price: number;
  buy_date: string;
};

type TransactionRecord = {
  id: number;
  symbol: string;
  txn_type: string;
  quantity: number;
  price: number;
  txn_date: string;
};

type ExpenseRecord = {
  amount: number;
  category: string;
  [key: string]: unknown;
};

type BudgetRecord = {
  category: string;
  monthly_limit: number;
  spent: number;
};

type StoredExpenseRecord = ExpenseRecord & { expense_id: string };

type UpstoxStatus = {
  connected: boolean;
  expired: boolean;
  account: string | null;
  token_expires_at: number | null;
  max_order_value_inr: number;
  live_orders_enabled: boolean;
};

const STORAGE_KEYS = {
  watchlist: "artha:public-demo:watchlist",
  portfolio: "artha:public-demo:portfolio",
  transactions: "artha:public-demo:transactions",
  expenses: "artha:public-demo:expenses",
  budgets: "artha:public-demo:budgets",
};

function isObjectRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

const isWatchlistRecord = (value: unknown): value is WatchlistRecord =>
  isObjectRecord(value) &&
  isFiniteNumber(value.id) &&
  typeof value.symbol === "string" &&
  typeof value.exchange === "string" &&
  typeof value.added_at === "string";

const isPortfolioRecord = (value: unknown): value is PortfolioRecord =>
  isObjectRecord(value) &&
  isFiniteNumber(value.id) &&
  typeof value.symbol === "string" &&
  isFiniteNumber(value.quantity) &&
  isFiniteNumber(value.buy_price) &&
  typeof value.buy_date === "string";

const isTransactionRecord = (value: unknown): value is TransactionRecord =>
  isObjectRecord(value) &&
  isFiniteNumber(value.id) &&
  typeof value.symbol === "string" &&
  typeof value.txn_type === "string" &&
  isFiniteNumber(value.quantity) &&
  isFiniteNumber(value.price) &&
  typeof value.txn_date === "string";

const isExpenseRecord = (value: unknown): value is StoredExpenseRecord =>
  isObjectRecord(value) &&
  typeof value.expense_id === "string" &&
  typeof value.category === "string" &&
  isFiniteNumber(value.amount);

const isBudgetRecord = (value: unknown): value is BudgetRecord =>
  isObjectRecord(value) &&
  typeof value.category === "string" &&
  isFiniteNumber(value.monthly_limit) &&
  isFiniteNumber(value.spent);

function readLocal<T>(key: string, isItem: (value: unknown) => value is T): T[] {
  if (typeof window === "undefined") return [];
  let raw: string | null;
  try {
    raw = window.localStorage.getItem(key);
  } catch {
    throw new Error("Browser storage is unavailable. Check your browser privacy settings.");
  }
  if (raw === null) return [];

  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    throw new Error("Saved browser data is unreadable. Clear this site's local storage and try again.");
  }
  if (!Array.isArray(value) || !value.every(isItem)) {
    throw new Error("Saved browser data has an invalid format. Clear this site's local storage and try again.");
  }
  return value;
}

function writeLocal<T>(key: string, value: T[]): void {
  if (typeof window === "undefined") {
    throw new Error("Browser storage is not available.");
  }
  window.localStorage.setItem(key, JSON.stringify(value));
}

function nextId(items: { id: number }[]): number {
  return items.reduce((max, item) => Math.max(max, item.id), 0) + 1;
}

async function req<T = any>(
  path: string,
  method = "GET",
  body?: any,
  credentials: RequestCredentials = "omit",
): Promise<T> {
  const opts: RequestInit = {
    method,
    headers: { "Content-Type": "application/json" },
    credentials,
  };
  if (body !== undefined) opts.body = JSON.stringify(body);
  const res = await fetch(`${BASE}${path}`, opts);
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || `HTTP ${res.status}`);
  }
  return res.json();
}

export const api = {
  // Health
  health: () => req("/api/health"),

  // Stocks (Weeks 1-4)
  quote: (symbol: string) => req(`/api/v1/stocks/quote/${encodeURIComponent(symbol)}`),
  historical: (symbol: string, period = "3mo", interval = "1d") =>
    req(`/api/v1/stocks/historical/${encodeURIComponent(symbol)}?period=${period}&interval=${interval}`),
  analyze: (symbol: string) => req(`/api/v1/stocks/analyze/${encodeURIComponent(symbol)}`),
  compare: (symbols: string) => req(`/api/v1/stocks/compare?symbols=${encodeURIComponent(symbols)}`),
  marketStatus: () => req("/api/v1/stocks/market-status"),
  returns: (symbol: string) => req(`/api/v1/stocks/returns/${encodeURIComponent(symbol)}`),
  sentiment: (text: string) => req("/api/v1/stocks/sentiment", "POST", { text }),
  newsAndSentiment: (symbol: string, limit = 10) => req(`/api/v1/stocks/news/${encodeURIComponent(symbol)}?limit=${limit}`),
  fundamentals: (symbol: string) => req(`/api/v1/stocks/fundamentals/${encodeURIComponent(symbol)}`),

  // Sectors (Week 5-6)
  sectorList: () => req("/api/v1/sectors/list"),
  sectorCompare: (sector: string) => req(`/api/v1/sectors/compare?sector=${sector}`),

  // Public demo personal data stays in this browser.
  watchlistGet: async () => ({
    watchlist: readLocal(STORAGE_KEYS.watchlist, isWatchlistRecord).sort((a, b) =>
      b.added_at.localeCompare(a.added_at)
    ),
  }),
  watchlistAdd: async (symbol: string, exchange = "NSE") => {
    const watchlist = readLocal(STORAGE_KEYS.watchlist, isWatchlistRecord);
    const normalizedSymbol = symbol.trim().toUpperCase();
    const updated = watchlist.filter((item) => item.symbol !== normalizedSymbol);
    updated.push({
      id: nextId(updated),
      symbol: normalizedSymbol,
      exchange: exchange.toUpperCase(),
      added_at: new Date().toISOString(),
    });
    writeLocal(STORAGE_KEYS.watchlist, updated);
    return { status: "added", symbol: normalizedSymbol, exchange: exchange.toUpperCase() };
  },
  watchlistRemove: async (symbol: string) => {
    const normalizedSymbol = symbol.trim().toUpperCase();
    const watchlist = readLocal(STORAGE_KEYS.watchlist, isWatchlistRecord);
    writeLocal(
      STORAGE_KEYS.watchlist,
      watchlist.filter((item) => item.symbol !== normalizedSymbol)
    );
    return { status: "removed", symbol: normalizedSymbol };
  },

  portfolioGet: async () => {
    const saved = readLocal(STORAGE_KEYS.portfolio, isPortfolioRecord);
    let quotesUnavailable = false;
    const holdings = await Promise.all(saved.map(async (item) => {
      let currentPrice = item.buy_price;
      try {
        const quote = await req<{ current_price?: number }>(
          `/api/v1/stocks/quote/${encodeURIComponent(item.symbol)}`
        );
        if (typeof quote.current_price === "number" && quote.current_price > 0) {
          currentPrice = quote.current_price;
        } else {
          quotesUnavailable = true;
        }
      } catch {
        quotesUnavailable = true;
      }

      const invested = Number((item.quantity * item.buy_price).toFixed(2));
      const currentValue = Number((item.quantity * currentPrice).toFixed(2));
      const pnl = Number((currentValue - invested).toFixed(2));
      return {
        ...item,
        current_price: currentPrice,
        invested,
        current_value: currentValue,
        pnl,
        pnl_pct: invested ? Number((pnl / invested * 100).toFixed(2)) : 0,
      };
    }));

    const totalInvested = holdings.reduce((total, item) => total + item.invested, 0);
    const currentValue = holdings.reduce((total, item) => total + item.current_value, 0);
    const totalPnl = Number((currentValue - totalInvested).toFixed(2));
    return {
      holdings,
      summary: {
        total_invested: Number(totalInvested.toFixed(2)),
        current_value: Number(currentValue.toFixed(2)),
        total_pnl: totalPnl,
        total_pnl_pct: totalInvested ? Number((totalPnl / totalInvested * 100).toFixed(2)) : 0,
        quotes_unavailable: quotesUnavailable,
      },
    };
  },
  portfolioAdd: async (item: { symbol: string; quantity: number; buy_price: number; buy_date: string }) => {
    const holdings = readLocal(STORAGE_KEYS.portfolio, isPortfolioRecord);
    const holding = { ...item, id: nextId(holdings) };
    writeLocal(STORAGE_KEYS.portfolio, [...holdings, holding]);

    const transactions = readLocal(STORAGE_KEYS.transactions, isTransactionRecord);
    writeLocal(STORAGE_KEYS.transactions, [
      ...transactions,
      {
        id: nextId(transactions),
        symbol: item.symbol,
        txn_type: "BUY",
        quantity: item.quantity,
        price: item.buy_price,
        txn_date: item.buy_date,
      },
    ]);
    return { status: "added", ...item };
  },
  portfolioRemove: async (id: number) => {
    const holdings = readLocal(STORAGE_KEYS.portfolio, isPortfolioRecord);
    writeLocal(STORAGE_KEYS.portfolio, holdings.filter((item) => item.id !== id));
    return { status: "removed", id };
  },
  transactions: async () => ({
    transactions: readLocal(STORAGE_KEYS.transactions, isTransactionRecord).sort((a, b) =>
      b.txn_date.localeCompare(a.txn_date)
    ),
  }),

  // Calculators (Week 5-6)
  sip: (data: { monthly_amount: number; annual_return: number; years: number; step_up_percent?: number }) =>
    req("/api/v1/calculators/sip", "POST", data),
  tax: (data: { buy_price: number; sell_price: number; quantity: number; holding_days: number; asset_type?: string }) =>
    req("/api/v1/calculators/tax", "POST", data),

  // Personal finance records stay in this browser.
  addExpense: async (data: ExpenseRecord) => {
    const expenses = readLocal(STORAGE_KEYS.expenses, isExpenseRecord);
    const expense_id = `exp_${Date.now()}`;
    const entry = { ...data, expense_id };
    writeLocal(STORAGE_KEYS.expenses, [...expenses, entry]);
    return { expense_id, status: "added", ...data };
  },
  getExpenses: async () => {
    const expenses = readLocal(STORAGE_KEYS.expenses, isExpenseRecord);
    const by_category: Record<string, number> = {};
    for (const expense of expenses) {
      by_category[expense.category] = Number(
        ((by_category[expense.category] ?? 0) + expense.amount).toFixed(2)
      );
    }
    return {
      total_expenses: expenses.length,
      total_amount: Number(expenses.reduce((total, expense) => total + expense.amount, 0).toFixed(2)),
      by_category,
      expenses,
    };
  },
  setBudget: async (category: string, monthly_limit: number) => {
    const budgets = readLocal(STORAGE_KEYS.budgets, isBudgetRecord);
    const updated = budgets.filter((budget) => budget.category !== category);
    updated.push({ category, monthly_limit, spent: 0 });
    writeLocal(STORAGE_KEYS.budgets, updated);
    return { budget_id: `budget_${category}`, category, monthly_limit, status: "created" };
  },
  getBudget: async () => {
    const budgets = readLocal(STORAGE_KEYS.budgets, isBudgetRecord).map((budget) => ({
      ...budget,
      remaining: budget.monthly_limit - budget.spent,
      utilization_pct: budget.monthly_limit
        ? Number((budget.spent / budget.monthly_limit * 100).toFixed(1))
        : 0,
    }));
    return { budgets, total_budgets: budgets.length };
  },
  calcEmi: (data: any) => req("/api/v1/debt/calculate-emi", "POST", data),
  insuranceNeeds: (data: any) => req("/api/v1/insurance/needs-analysis", "POST", data),
  retirementCorpus: (data: any) => req("/api/v1/retirement/corpus-calculation", "POST", data),
  emergencyFund: (monthly_expenses: number, months = 6) =>
    req("/api/v1/emergency-fund/calculate", "POST", { monthly_expenses, months }),

  // Wellness (Week 7-8)
  wellnessScore: (params: Record<string, string | number | boolean>) => {
    const qs = new URLSearchParams(
      Object.entries(params).map(([k, v]) => [k, String(v)])
    ).toString();
    return req(`/api/v1/wellness/financial-score?${qs}`);
  },

  // Auth
  authMe: () => req("/api/v1/auth/me", "GET", undefined, "include"),
  authRegister: (email: string, password: string) =>
    req("/api/v1/auth/register", "POST", { email, password }, "include"),
  authLogin: (email: string, password: string) =>
    req("/api/v1/auth/login", "POST", { email, password }, "include"),
  authLogout: () => req("/api/v1/auth/logout", "POST", {}, "include"),
  authVerify: (token: string) =>
    req("/api/v1/auth/verify", "POST", { token }, "include"),
  authForgotPassword: (email: string) =>
    req("/api/v1/auth/password/forgot", "POST", { email }, "include"),
  authResetPassword: (token: string, password: string) =>
    req("/api/v1/auth/password/reset", "POST", { token, password }, "include"),

  brokerUpstoxStatus: () =>
    req<UpstoxStatus>("/api/v1/brokers/upstox/status", "GET", undefined, "include"),
  brokerUpstoxConnect: () =>
    req<{ authorization_url: string }>(
      "/api/v1/brokers/upstox/connect",
      "POST",
      {},
      "include",
    ),
  brokerUpstoxDisconnect: () =>
    req<{ message: string }>(
      "/api/v1/brokers/upstox/disconnect",
      "DELETE",
      undefined,
      "include",
    ),

  // Chat (Week 6-8)
  chat: (message: string, history: { role: "user" | "assistant"; content: string }[] = []) =>
    req("/api/v1/chat/query", "POST", { message, history }),

  // Monitoring
  monitoring: async () => {
    const monitoring = await req("/api/v1/monitoring/summary");
    return {
      ...monitoring,
      database: {
        ...monitoring.database,
        watchlist_entries: readLocal(STORAGE_KEYS.watchlist, isWatchlistRecord).length,
        portfolio_entries: readLocal(STORAGE_KEYS.portfolio, isPortfolioRecord).length,
        transactions: readLocal(STORAGE_KEYS.transactions, isTransactionRecord).length,
      },
    };
  },

  // Options (Week 3-4 Advanced)
  optionsChain: (symbol: string, expiryIndex = 0) =>
    req(`/api/v1/options/chain/${encodeURIComponent(symbol)}?expiry_index=${expiryIndex}`),
  blackScholes: (data: {
    spot_price: number; strike_price: number; time_to_expiry_days: number;
    risk_free_rate?: number; volatility: number; option_type: string;
  }) => req("/api/v1/options/black-scholes", "POST", data),
  optionsPopular: () => req("/api/v1/options/popular"),

  // Futures (Week 3-4 Advanced)
  futuresList:   () => req("/api/v1/futures/list"),
  futuresQuotes: () => req("/api/v1/futures/quotes"),
  futuresQuote:  (symbol: string, expiryDays = 30) =>
    req(`/api/v1/futures/quote/${encodeURIComponent(symbol)}?expiry_days=${expiryDays}`),

  // Bonds (Week 3-4 Advanced)
  rbiRates:    () => req("/api/v1/bonds/rbi-rates"),
  yieldCurve:  () => req("/api/v1/bonds/yield-curve"),
  bondEtfs:    () => req("/api/v1/bonds/etfs"),
  bondYtm: (data: {
    face_value?: number; coupon_rate: number; current_price: number;
    years_to_maturity: number; frequency?: number;
  }) => req("/api/v1/bonds/ytm", "POST", data),

  // Economic Indicators (Week 3-4 Advanced)
  economicIndicators: () => req("/api/v1/economic/indicators"),
  economicCurrency:   () => req("/api/v1/economic/currency"),
  economicCommodities:() => req("/api/v1/economic/commodities"),
  economicDashboard:  () => req("/api/v1/economic/dashboard"),
};
