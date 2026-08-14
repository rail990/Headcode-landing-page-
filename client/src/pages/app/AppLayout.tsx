import { useAuth } from "@/_core/hooks/useAuth";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { getLoginUrl } from "@/const";
import {
  LayoutDashboard,
  LogOut,
  Settings,
  Train,
  Home,
  Map,
  Boxes,
  Signal,
  GitBranch,
  Gauge,
  Gamepad2,
  Wrench,
} from "lucide-react";
import { useLocation, useParams } from "wouter";

const mainNavItems = [
  { icon: LayoutDashboard, label: "My Layouts", path: "/app" },
  { icon: Settings, label: "Settings", path: "/app/settings" },
];

// Layout-specific nav items (shown when inside a layout)
const layoutNavItems = [
  { icon: Map, label: "Layout Editor", pathSuffix: "" },
  { icon: Wrench, label: "Physical Setup", pathSuffix: "/physical-setup" },
  { icon: Boxes, label: "Blocks", pathSuffix: "/blocks" },
  { icon: Signal, label: "Signals", pathSuffix: "/signals" },
  { icon: GitBranch, label: "Routes", pathSuffix: "/routes" },
  { icon: Gauge, label: "Locos", pathSuffix: "/locos" },
  { icon: Gamepad2, label: "Control Panel", pathSuffix: "/control" },
];

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const [location, setLocation] = useLocation();

  // Extract layout ID from the URL if we're inside a layout
  const layoutMatch = location.match(/^\/app\/layout\/(\d+)/);
  const currentLayoutId = layoutMatch ? layoutMatch[1] : null;

  return (
    <div className="flex h-screen bg-background text-foreground">
      {/* Sidebar */}
      <aside className="w-64 border-r border-border flex flex-col bg-card shrink-0">
        {/* Logo */}
        <div className="h-16 flex items-center px-4 border-b border-border">
          <button
            onClick={() => setLocation("/app")}
            className="flex items-center gap-2 hover:opacity-80 transition-opacity"
          >
            <Train className="h-6 w-6 text-primary" />
            <span className="font-bold text-lg tracking-tight">HEADCODE</span>
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {/* Main nav */}
          {mainNavItems.map(item => {
            const isActive = location === item.path;
            return (
              <button
                key={item.path}
                onClick={() => setLocation(item.path)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:text-foreground hover:bg-accent"
                }`}
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </button>
            );
          })}

          {/* Layout-specific nav (shown when inside a layout) */}
          {currentLayoutId && (
            <>
              <div className="pt-4 pb-2 px-3">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Current Layout
                </p>
              </div>
              {layoutNavItems.map(item => {
                const fullPath = `/app/layout/${currentLayoutId}${item.pathSuffix}`;
                const isActive = location === fullPath;
                return (
                  <button
                    key={item.pathSuffix}
                    onClick={() => setLocation(fullPath)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                      isActive
                        ? "bg-primary/10 text-primary"
                        : "text-muted-foreground hover:text-foreground hover:bg-accent"
                    }`}
                  >
                    <item.icon className="h-4 w-4" />
                    {item.label}
                  </button>
                );
              })}
            </>
          )}
        </nav>

        {/* Back to site link */}
        <div className="px-3 pb-2">
          <button
            onClick={() => setLocation("/")}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
          >
            <Home className="h-4 w-4" />
            Back to website
          </button>
        </div>

        {/* User profile */}
        <div className="p-3 border-t border-border">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="flex items-center gap-3 w-full px-2 py-2 rounded-lg hover:bg-accent transition-colors text-left">
                <Avatar className="h-8 w-8">
                  <AvatarFallback className="text-xs font-medium bg-primary/10 text-primary">
                    {user?.name?.charAt(0)?.toUpperCase() || "?"}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">
                    {user?.name || "User"}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">
                    {user?.email || ""}
                  </p>
                </div>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuItem
                onClick={logout}
                className="text-destructive focus:text-destructive cursor-pointer"
              >
                <LogOut className="mr-2 h-4 w-4" />
                Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-auto">{children}</main>
    </div>
  );
}
