import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import CorporateHome from "./pages/CorporateHome";
import AppDashboard from "./pages/app/AppDashboard";
import LayoutEditor from "./pages/app/LayoutEditor";
import LocoRoster from "./pages/app/LocoRoster";
import ControlPanel from "./pages/app/ControlPanel";
import RouteManager from "./pages/app/RouteManager";
import SignalManager from "./pages/app/SignalManager";
import BlockManager from "./pages/app/BlockManager";
import Settings from "./pages/app/Settings";
import PhysicalLayoutSetup from "./pages/app/PhysicalLayoutSetup";

function Router() {
  return (
    <Switch>
      <Route path={"/"} component={CorporateHome} />
      <Route path={"/railway"} component={Home} />
      <Route path={"/app"} component={AppDashboard} />
      <Route path={"/app/layout/:id"} component={LayoutEditor} />
      <Route
        path={"/app/layout/:id/physical-setup"}
        component={PhysicalLayoutSetup}
      />
      <Route path={"/app/layout/:id/locos"} component={LocoRoster} />
      <Route path={"/app/layout/:id/control"} component={ControlPanel} />
      <Route path={"/app/layout/:id/routes"} component={RouteManager} />
      <Route path={"/app/layout/:id/signals"} component={SignalManager} />
      <Route path={"/app/layout/:id/blocks"} component={BlockManager} />
      <Route path={"/app/settings"} component={Settings} />
      <Route path={"/404"} component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="dark">
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
