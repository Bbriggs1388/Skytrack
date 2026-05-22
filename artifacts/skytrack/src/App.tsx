import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { Layout } from "@/components/layout";
import TrackingPage from "@/pages/tracking";
import AdminDashboard from "@/pages/admin";
import AdminShipmentDetail from "@/pages/admin-shipment";
import CustomsClearance from "@/pages/customs";

const queryClient = new QueryClient();

function Router() {
  return (
    <Switch>
      <Route path="/" component={TrackingPage} />
      <Route path="/admin" component={AdminDashboard} />
      <Route path="/admin/shipment/:id" component={AdminShipmentDetail} />
      <Route path="/customs" component={CustomsClearance} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <div className="min-h-screen bg-background text-foreground font-sans">
            <div className="scanline" />
            <div className="crt-vignette" />
            <Layout>
              <Router />
            </Layout>
          </div>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
