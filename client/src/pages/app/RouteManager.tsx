import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { trpc } from "@/lib/trpc";
import { ArrowLeft, Plus, Route, Trash2, Settings2, AlertTriangle, Boxes, Signal as SignalIcon, GitBranch } from "lucide-react";
import { useState } from "react";
import { useLocation, useParams } from "wouter";
import AppLayout from "./AppLayout";

export default function RouteManager() {
  const params = useParams<{ id: string }>();
  const layoutId = parseInt(params.id || "0");
  const [, setLocation] = useLocation();
  const { user } = useAuth();

  const [addOpen, setAddOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editingRoute, setEditingRoute] = useState<any>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [color, setColor] = useState("#3b82f6");

  // Point/signal sequence state for editing
  const [selectedBlocks, setSelectedBlocks] = useState<number[]>([]);
  const [pointSettings, setPointSettings] = useState<{ pointId: number; position: "normal" | "reverse" }[]>([]);
  const [signalSettings, setSignalSettings] = useState<{ signalId: number; aspect: "red" | "yellow" | "double_yellow" | "green" }[]>([]);

  const layoutQuery = trpc.layouts.get.useQuery({ id: layoutId }, { enabled: !!user && layoutId > 0 });
  const routesQuery = trpc.routes.list.useQuery({ layoutId }, { enabled: !!user && layoutId > 0 });
  const pointsQuery = trpc.points.list.useQuery({ layoutId }, { enabled: !!user && layoutId > 0 });
  const blocksQuery = trpc.blocks.list.useQuery({ layoutId }, { enabled: !!user && layoutId > 0 });
  const signalsQuery = trpc.signals.list.useQuery({ layoutId }, { enabled: !!user && layoutId > 0 });

  const createMutation = trpc.routes.create.useMutation({
    onSuccess: () => {
      routesQuery.refetch();
      setAddOpen(false);
      resetForm();
    },
  });
  const updateMutation = trpc.routes.update.useMutation({
    onSuccess: () => {
      routesQuery.refetch();
      setEditOpen(false);
      setEditingRoute(null);
    },
  });
  const deleteMutation = trpc.routes.delete.useMutation({
    onSuccess: () => routesQuery.refetch(),
  });

  const resetForm = () => {
    setName("");
    setDescription("");
    setColor("#3b82f6");
    setSelectedBlocks([]);
    setPointSettings([]);
    setSignalSettings([]);
  };

  const openEditDialog = (route: any) => {
    setEditingRoute(route);
    setName(route.name);
    setDescription(route.description || "");
    setColor(route.color || "#3b82f6");
    setSelectedBlocks(Array.isArray(route.reservedBlocks) ? route.reservedBlocks : []);
    setPointSettings(Array.isArray(route.pointSequence) ? route.pointSequence : []);
    setSignalSettings(Array.isArray(route.signalSequence) ? route.signalSequence : []);
    setEditOpen(true);
  };

  const toggleBlock = (blockId: number) => {
    setSelectedBlocks((prev) =>
      prev.includes(blockId) ? prev.filter((id) => id !== blockId) : [...prev, blockId]
    );
  };

  const updatePointSetting = (pointId: number, position: "normal" | "reverse") => {
    setPointSettings((prev) => {
      const existing = prev.findIndex((p) => p.pointId === pointId);
      if (existing >= 0) {
        const updated = [...prev];
        updated[existing] = { pointId, position };
        return updated;
      }
      return [...prev, { pointId, position }];
    });
  };

  const removePointSetting = (pointId: number) => {
    setPointSettings((prev) => prev.filter((p) => p.pointId !== pointId));
  };

  const updateSignalSetting = (signalId: number, aspect: "red" | "yellow" | "double_yellow" | "green") => {
    setSignalSettings((prev) => {
      const existing = prev.findIndex((s) => s.signalId === signalId);
      if (existing >= 0) {
        const updated = [...prev];
        updated[existing] = { signalId, aspect };
        return updated;
      }
      return [...prev, { signalId, aspect }];
    });
  };

  const removeSignalSetting = (signalId: number) => {
    setSignalSettings((prev) => prev.filter((s) => s.signalId !== signalId));
  };

  // Detect block conflicts with other routes
  const getConflictingRoutes = (blockIds: number[]) => {
    if (!routesQuery.data || blockIds.length === 0) return [];
    return routesQuery.data.filter((route) => {
      if (editingRoute && route.id === editingRoute.id) return false;
      const routeBlocks = Array.isArray(route.reservedBlocks) ? route.reservedBlocks as number[] : [];
      return routeBlocks.some((b) => blockIds.includes(b));
    });
  };

  const conflicts = getConflictingRoutes(selectedBlocks);

  const RouteConfigForm = ({ isEdit }: { isEdit: boolean }) => (
    <div className="space-y-5 pt-4 max-h-[70vh] overflow-y-auto pr-1">
      {/* Basic info */}
      <div className="space-y-2">
        <Label>Route Name</Label>
        <Input placeholder="e.g., Platform 1 to Bay" value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div className="space-y-2">
        <Label>Description</Label>
        <Textarea placeholder="Describe the route path..." value={description} onChange={(e) => setDescription(e.target.value)} rows={2} />
      </div>
      <div className="space-y-2">
        <Label>Colour</Label>
        <div className="flex items-center gap-3">
          <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="w-10 h-10 rounded cursor-pointer" />
          <Input value={color} onChange={(e) => setColor(e.target.value)} className="flex-1" />
        </div>
      </div>

      {/* Reserved Blocks */}
      <div className="space-y-2 border-t border-border pt-4">
        <Label className="flex items-center gap-2">
          <Boxes className="h-3.5 w-3.5" />
          Reserved Blocks
        </Label>
        <p className="text-xs text-muted-foreground">Select blocks this route passes through. These will be reserved when the route is set, preventing conflicts.</p>
        {blocksQuery.data && blocksQuery.data.length > 0 ? (
          <div className="grid grid-cols-2 gap-1.5 mt-2">
            {blocksQuery.data.map((block) => (
              <button
                key={block.id}
                onClick={() => toggleBlock(block.id)}
                className={`text-left px-3 py-2 rounded-lg text-xs transition-colors border ${
                  selectedBlocks.includes(block.id)
                    ? "bg-primary/10 text-primary border-primary/30"
                    : "bg-muted/50 text-foreground border-transparent hover:bg-muted"
                }`}
              >
                {block.name}
              </button>
            ))}
          </div>
        ) : (
          <p className="text-xs text-muted-foreground italic">No blocks configured yet. Add blocks first.</p>
        )}

        {/* Conflict warning */}
        {conflicts.length > 0 && (
          <div className="flex items-start gap-2 p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 mt-2">
            <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-medium text-amber-500">Block Conflict Detected</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                Shares blocks with: {conflicts.map((r) => r.name).join(", ")}. These routes cannot be set simultaneously.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Point Sequence */}
      <div className="space-y-2 border-t border-border pt-4">
        <Label className="flex items-center gap-2">
          <GitBranch className="h-3.5 w-3.5" />
          Point Positions
        </Label>
        <p className="text-xs text-muted-foreground">Configure which position each point should be set to when this route is activated.</p>
        {pointsQuery.data && pointsQuery.data.length > 0 ? (
          <div className="space-y-2 mt-2">
            {pointsQuery.data.map((point) => {
              const setting = pointSettings.find((p) => p.pointId === point.id);
              return (
                <div key={point.id} className="flex items-center gap-2">
                  <span className="text-xs flex-1 truncate">{point.name}</span>
                  <Select
                    value={setting?.position || "none"}
                    onValueChange={(v) => {
                      if (v === "none") removePointSetting(point.id);
                      else updatePointSetting(point.id, v as "normal" | "reverse");
                    }}
                  >
                    <SelectTrigger className="w-28 h-8 text-xs">
                      <SelectValue placeholder="Not set" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Not used</SelectItem>
                      <SelectItem value="normal">Normal</SelectItem>
                      <SelectItem value="reverse">Reverse</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-xs text-muted-foreground italic">No points configured yet.</p>
        )}
      </div>

      {/* Signal Sequence */}
      <div className="space-y-2 border-t border-border pt-4">
        <Label className="flex items-center gap-2">
          <SignalIcon className="h-3.5 w-3.5" />
          Signal Aspects
        </Label>
        <p className="text-xs text-muted-foreground">Set the aspect each signal should show when this route is set.</p>
        {signalsQuery.data && signalsQuery.data.length > 0 ? (
          <div className="space-y-2 mt-2">
            {signalsQuery.data.map((signal) => {
              const setting = signalSettings.find((s) => s.signalId === signal.id);
              return (
                <div key={signal.id} className="flex items-center gap-2">
                  <span className="text-xs flex-1 truncate">{signal.name}</span>
                  <Select
                    value={setting?.aspect || "none"}
                    onValueChange={(v) => {
                      if (v === "none") removeSignalSetting(signal.id);
                      else updateSignalSetting(signal.id, v as "red" | "yellow" | "double_yellow" | "green");
                    }}
                  >
                    <SelectTrigger className="w-28 h-8 text-xs">
                      <SelectValue placeholder="Not set" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Not used</SelectItem>
                      <SelectItem value="red">Red</SelectItem>
                      <SelectItem value="yellow">Yellow</SelectItem>
                      <SelectItem value="double_yellow">Dbl Yellow</SelectItem>
                      <SelectItem value="green">Green</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-xs text-muted-foreground italic">No signals configured yet.</p>
        )}
      </div>

      {/* Submit */}
      <Button
        className="w-full"
        onClick={() => {
          const payload = {
            layoutId,
            name,
            description: description || undefined,
            color,
            pointSequence: pointSettings.length > 0 ? pointSettings : undefined,
            signalSequence: signalSettings.length > 0 ? signalSettings : undefined,
            reservedBlocks: selectedBlocks.length > 0 ? selectedBlocks : undefined,
          };
          if (isEdit && editingRoute) {
            updateMutation.mutate({ id: editingRoute.id, ...payload });
          } else {
            createMutation.mutate(payload);
          }
        }}
        disabled={!name.trim() || createMutation.isPending || updateMutation.isPending}
      >
        {(createMutation.isPending || updateMutation.isPending) ? "Saving..." : isEdit ? "Save Changes" : "Create Route"}
      </Button>
    </div>
  );

  return (
    <AppLayout>
      <div className="flex flex-col h-full">
        <div className="h-14 border-b border-border flex items-center justify-between px-4 bg-card shrink-0">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" onClick={() => setLocation(`/app/layout/${layoutId}`)}>
              <ArrowLeft className="h-4 w-4 mr-1" />
              Back to Layout
            </Button>
            <div className="h-6 w-px bg-border" />
            <Route className="h-4 w-4 text-primary" />
            <h2 className="font-semibold">Route Manager</h2>
            {layoutQuery.data && (
              <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded">
                {layoutQuery.data.name}
              </span>
            )}
          </div>
          <Dialog open={addOpen} onOpenChange={(open) => { setAddOpen(open); if (!open) resetForm(); }}>
            <DialogTrigger asChild>
              <Button size="sm">
                <Plus className="h-4 w-4 mr-1" />
                Add Route
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>Create Route</DialogTitle>
              </DialogHeader>
              <RouteConfigForm isEdit={false} />
            </DialogContent>
          </Dialog>
        </div>

        <div className="flex-1 overflow-auto p-6">
          {routesQuery.isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => <Skeleton key={i} className="h-20 rounded-xl" />)}
            </div>
          ) : routesQuery.data?.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16">
              <Route className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">No routes yet</h3>
              <p className="text-muted-foreground text-center max-w-sm mb-6">
                Routes define sequences of point positions and signal aspects that can be set with one click from the control panel.
              </p>
              <Button onClick={() => setAddOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Create your first route
              </Button>
            </div>
          ) : (
            <div className="space-y-3 max-w-3xl">
              {routesQuery.data?.map((route) => {
                const routeBlocks = Array.isArray(route.reservedBlocks) ? route.reservedBlocks as number[] : [];
                const routePoints = Array.isArray(route.pointSequence) ? route.pointSequence as any[] : [];
                const routeSignals = Array.isArray(route.signalSequence) ? route.signalSequence as any[] : [];
                return (
                  <Card key={route.id} className="group">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-4 h-4 rounded-full" style={{ backgroundColor: route.color || "#3b82f6" }} />
                          <div>
                            <h4 className="font-medium">{route.name}</h4>
                            {route.description && (
                              <p className="text-sm text-muted-foreground mt-0.5">{route.description}</p>
                            )}
                            <div className="flex items-center gap-3 mt-1">
                              {routeBlocks.length > 0 && (
                                <span className="text-xs text-muted-foreground">{routeBlocks.length} block{routeBlocks.length !== 1 ? "s" : ""}</span>
                              )}
                              {routePoints.length > 0 && (
                                <span className="text-xs text-muted-foreground">{routePoints.length} point{routePoints.length !== 1 ? "s" : ""}</span>
                              )}
                              {routeSignals.length > 0 && (
                                <span className="text-xs text-muted-foreground">{routeSignals.length} signal{routeSignals.length !== 1 ? "s" : ""}</span>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={`text-xs px-2 py-1 rounded ${
                            route.state === "set" ? "bg-green-500/10 text-green-500" :
                            route.state === "locked" ? "bg-amber-500/10 text-amber-500" :
                            "bg-muted text-muted-foreground"
                          }`}>
                            {route.state || "unset"}
                          </span>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="opacity-0 group-hover:opacity-100 transition-opacity"
                            onClick={() => openEditDialog(route)}
                          >
                            <Settings2 className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="opacity-0 group-hover:opacity-100 transition-opacity text-destructive hover:text-destructive"
                            onClick={() => deleteMutation.mutate({ id: route.id })}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>

        {/* Edit dialog */}
        <Dialog open={editOpen} onOpenChange={(open) => { setEditOpen(open); if (!open) { setEditingRoute(null); resetForm(); } }}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Edit Route</DialogTitle>
            </DialogHeader>
            <RouteConfigForm isEdit={true} />
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  );
}
