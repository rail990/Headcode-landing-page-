import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { getLoginUrl } from "@/const";
import { trpc } from "@/lib/trpc";
import { LayoutDashboard, Plus, Train, ArrowRight, Settings } from "lucide-react";
import { useState } from "react";
import { useLocation } from "wouter";
import AppLayout from "./AppLayout";

export default function AppDashboard() {
  const { user, loading: authLoading } = useAuth();
  const [, setLocation] = useLocation();
  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newMode, setNewMode] = useState<"dc" | "dcc" | "hybrid">("dcc");
  const [newGauge, setNewGauge] = useState("N");

  const layoutsQuery = trpc.layouts.list.useQuery(undefined, { enabled: !!user });
  const createMutation = trpc.layouts.create.useMutation({
    onSuccess: () => {
      layoutsQuery.refetch();
      setCreateOpen(false);
      setNewName("");
    },
  });

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <Skeleton className="h-64 w-96" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background text-foreground">
        <div className="flex flex-col items-center gap-6 p-8 max-w-md">
          <Train className="h-16 w-16 text-primary" />
          <h1 className="text-2xl font-bold text-center">Sign in to Headcode</h1>
          <p className="text-muted-foreground text-center">
            Access your layout control panel, configure routes, and manage your locomotive roster.
          </p>
          <Button onClick={() => { window.location.href = getLoginUrl(); }} size="lg" className="w-full">
            Sign in to continue
          </Button>
          <Button variant="outline" onClick={() => setLocation("/")} className="w-full">
            Back to homepage
          </Button>
        </div>
      </div>
    );
  }

  return (
    <AppLayout>
      <div className="p-6 max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-foreground">My Layouts</h1>
            <p className="text-muted-foreground mt-1">
              Design, configure, and control your model railway layouts
            </p>
          </div>
          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
            <DialogTrigger asChild>
              <Button size="lg">
                <Plus className="h-4 w-4 mr-2" />
                New Layout
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create New Layout</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-4">
                <div className="space-y-2">
                  <Label>Layout Name</Label>
                  <Input
                    placeholder="e.g., Ashbury Road"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Control Mode</Label>
                  <Select value={newMode} onValueChange={(v) => setNewMode(v as any)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="dcc">DCC (Digital Command Control)</SelectItem>
                      <SelectItem value="dc">DC (Analogue)</SelectItem>
                      <SelectItem value="hybrid">Hybrid (DC + DCC)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Gauge</Label>
                  <Select value={newGauge} onValueChange={setNewGauge}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="N">N Gauge (1:148)</SelectItem>
                      <SelectItem value="OO">OO Gauge (1:76)</SelectItem>
                      <SelectItem value="O">O Gauge (1:43)</SelectItem>
                      <SelectItem value="HO">HO Gauge (1:87)</SelectItem>
                      <SelectItem value="Z">Z Gauge (1:220)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button
                  className="w-full"
                  onClick={() => createMutation.mutate({ name: newName, mode: newMode, gauge: newGauge })}
                  disabled={!newName.trim() || createMutation.isPending}
                >
                  {createMutation.isPending ? "Creating..." : "Create Layout"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {layoutsQuery.isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-48 rounded-xl" />
            ))}
          </div>
        ) : layoutsQuery.data?.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="flex flex-col items-center justify-center py-16">
              <LayoutDashboard className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium text-foreground mb-2">No layouts yet</h3>
              <p className="text-muted-foreground text-center max-w-sm mb-6">
                Create your first layout to start designing track plans, configuring signals, and setting up routes.
              </p>
              <Button onClick={() => setCreateOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Create your first layout
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {layoutsQuery.data?.map((layout) => (
              <Card
                key={layout.id}
                className="hover:border-primary/50 transition-colors cursor-pointer group"
                onClick={() => setLocation(`/app/layout/${layout.id}`)}
              >
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <span>{layout.name}</span>
                    <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
                  </CardTitle>
                  <CardDescription>
                    {layout.mode.toUpperCase()} · {layout.gauge} Gauge
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">
                    {layout.description || "No description"}
                  </p>
                  <p className="text-xs text-muted-foreground mt-3">
                    Created {new Date(layout.createdAt).toLocaleDateString()}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
