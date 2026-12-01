import { Switch, Route, Router as WouterRouter } from "wouter";
import Layout from "@/components/Layout";
import Dashboard from "@/pages/index";
import Stocks from "@/pages/stocks";
import Options from "@/pages/options";
import Futures from "@/pages/futures";
import Bonds from "@/pages/bonds";
import EconomicIndicators from "@/pages/economic-indicators";
import Compare from "@/pages/compare";
import Sectors from "@/pages/sectors";
import Calculators from "@/pages/calculators";
import Wellness from "@/pages/wellness";
import Chat from "@/pages/chat";

function DisabledPersonalFeature({ title }: { title: string }) {
  return (
    <Layout title={title}>
      <div className="card" style={{ maxWidth: 640, padding: 24 }}>
        <div className="section-title">Unavailable in the public demo</div>
        <p style={{ color: "var(--text-2)", lineHeight: 1.6 }}>
          Portfolio, watchlist, and broker data are disabled because this demo
          does not require login and does not store personal information.
        </p>
      </div>
    </Layout>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/stocks" component={Stocks} />
      <Route path="/options" component={Options} />
      <Route path="/futures" component={Futures} />
      <Route path="/bonds" component={Bonds} />
      <Route path="/economic-indicators" component={EconomicIndicators} />
      <Route path="/compare" component={Compare} />
      <Route path="/portfolio" component={() => <DisabledPersonalFeature title="Portfolio" />} />
      <Route path="/watchlist" component={() => <DisabledPersonalFeature title="Watchlist" />} />
      <Route path="/sectors" component={Sectors} />
      <Route path="/calculators" component={Calculators} />
      <Route path="/wellness" component={Wellness} />
      <Route path="/brokers" component={() => <DisabledPersonalFeature title="Brokers" />} />
      <Route path="/chat" component={Chat} />
    </Switch>
  );
}

export default function App() {
  return (
    <WouterRouter base={import.meta.env.BASE_URL?.replace(/\/$/, "") ?? ""}>
      <Router />
    </WouterRouter>
  );
}
