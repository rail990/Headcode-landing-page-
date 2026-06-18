import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { trpc } from "@/lib/trpc";
import { ArrowLeft, Plus, Signal, Trash2, Hand } from "lucide-react";
import { useState } from "react";
import { useLocation, useParams } from "wouter";
import AppLayout from "./AppLayout";

export default function SignalManager() {
  const params = useParams<{ id: string }>();
  const layoutId = parseInt(params.id || "0");
  const [, setLocation] = useLocation();
  const { user } = useAuth();

  const [addOpen, setAddOpen] = useState(false);
  const [overrideOpen, setOverrideOpen] = useState(false);
  const [overrideSignal, setOverrideSignal] = useState<any>(null);
  const [overrideAspect, setOverrideAspect] = useState<string>("red");
  const [name, setName] = useState("");
  const [type, setType] = useState<"2_aspect" | "3_aspect" | "4_aspect" | "shunt">("3_aspect");
  const [protectsBlockId, setProtectsBlockId] = useState<string>("");
  const [autoClear, setAutoClear] = useState(true);
  const [dccAddress, setDccAddress] = useState("");

  const layoutQuery = trpc.layouts.get.useQuery({ id: layoutId }, { enabled: !!user && layoutId > 0 });
  const signalsQuery = trpc.signals.list.useQuery({ layoutId }, { enabled: !!user && layoutId > 0 });
  const blocksQuery = trpc.blocks.list.useQuery({ layoutId }, { enabled: !!user && layoutId > 0 });

  const createMutation = trpc.signals.create.useMutation({
    onSuccess: () => {
      signalsQuery.refetch();
      setAddOpen(false);
      setName("");
      setDccAddress("");
      setProtectsBlockId("");
    },
  });
  const deleteMutation = trpc.signals.delete.useMutation({
    onSuccess: () => signalsQuery.refetch(),
  });
  const updateMutation = trpc.signals.update.useMutation({
    onSuccess: () => {
      signalsQuery.refetch();
      setOverrideOpen(false);
      setOverrideSignal(null);
    },
  });

  const getAspectColor = (aspect: string | null) => {
    switch (aspect) {
      case "green": return "bg-green-500";
      case "yellow": return "bg-yellow-500";
      case "double_yellow": return "bg-yellow-400";
      default: return "bg-red-500";
    }
  };

  const getTypeLabel = (t: string) => {
    switch (t) {
      case "2_aspect": return "2-Aspect";
      case "3_aspect": return "3-Aspect";
      case "4_aspect": return "4-Aspect";
      case "shunt": return "Shunt";
      default: return t;
    }
  };

  const getAvailableAspects = (signalType: string) => {
    switch (signalType) {
      case "2_aspect": return [{ value: "red", label: "Red (Danger)" }, { value: "green", label: "Green (Clear)" }];
      case "3_aspect": return [{ value: "red", label: "Red (Danger)" }, { value: "yellow", label: "Yellow (Caution)" }, { value: "green", label: "Green (Clear)" }];
      case "4_aspect": return [{ value: "red", label: "Red (Danger)" }, { value: "yellow", label: "Yellow (Caution)" }, { value: "double_yellow", label: "Double Yellow (Preliminary Caution)" }, { value: "green", label: "Green (Clear)" }];
      case "shunt": return [{ value: "red", label: "Red (Stop)" }, { value: "yellow", label: "Yellow (Proceed)" }];
      default: return [{ value: "red", label: "Red" }, { value: "green", label: "Green" }];
    }
  };

  const openOverride = (signal: any) => {
    setOverrideSignal(signal);
    setOverrideAspect(signal.aspect || "red");
    setOverrideOpen(true);
  };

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
            <Signal className="h-4 w-4 text-primary" />
            <h2 className="font-semibold">Signal Configuration</h2>
            {layoutQuery.data && (
              <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded">
                {layoutQuery.data.name}
              </span>
            )}
          </div>
          <Dialog open={addOpen} onOpenChange={setAddOpen}>
            <DialogTrigger asChild>
              <Button size="sm">
                <Plus className="h-4 w-4 mr-1" />
                Add Signal
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add Signal</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-4">
                <div className="space-y-2">
                  <Label>Signal Name</Label>
                  <Input placeholder="e.g., S1 Down Main" value={name} onChange={(e) => setName(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>Signal Type</Label>
                  <Select value={type} onValueChange={(v) => setType(v as any)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="2_aspect">2-Aspect (Red/Green)</SelectItem>
                      <SelectItem value="3_aspect">3-Aspect (Red/Yellow/Green)</SelectItem>
                      <SelectItem value="4_aspect">4-Aspect (Red/Yellow/Double Yellow/Green)</SelectItem>
                      <SelectItem value="shunt">Shunt Signal</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Protects Block</Label>
                  <Select value={protectsBlockId} onValueChange={setProtectsBlockId}>
                    <SelectTrigger><SelectValue placeholder="Select block..." /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">None</SelectItem>
                      {blocksQuery.data?.map((block) => (
                        <SelectItem key={block.id} value={block.id.toString()}>
                          {block.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">The block that this signal protects — trains must stop before entering if signal is red.</p>
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Auto-Clear</Label>
                    <p className="text-xs text-muted-foreground">Automatically clear when protected block is free</p>
                  </div>
                  <Switch checked={autoClear} onCheckedChange={setAutoClear} />
                </div>
                {layoutQuery.data?.mode === "dcc" && (
                  <div className="space-y-2">
                    <Label>DCC Address (optional)</Label>
                    <Input type="number" placeholder="Signal decoder address" value={dccAddress} onChange={(e) => setDccAddress(e.target.value)} />
                  </div>
                )}
                <Button
                  className="w-full"
                  onClick={() => createMutation.mutate({
                    layoutId,
                    name,
                    type,
                    protectsBlockId: protectsBlockId && protectsBlockId !== "none" ? parseInt(protectsBlockId) : null,
                    x: 0,
                    y: 0,
                    autoClear,
                    dccAddress: dccAddress ? parseInt(dccAddress) : null,
                  })}
                  disabled={!name.trim() || createMutation.isPending}
                >
                  {createMutation.isPending ? "Adding..." : "Add Signal"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <div className="flex-1 overflow-auto p-6">
          {signalsQuery.isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => <Skeleton key={i} className="h-20 rounded-xl" />)}
            </div>
          ) : signalsQuery.data?.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16">
              <Signal className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">No signals yet</h3>
              <p className="text-muted-foreground text-center max-w-sm mb-6">
                Add signals to protect blocks and control train movements. Signals can automatically clear when their protected block is free.
              </p>
              <Button onClick={() => setAddOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add your first signal
              </Button>
            </div>
          ) : (
            <div className="space-y-3 max-w-3xl">
              {signalsQuery.data?.map((signal) => {
                const protectedBlock = blocksQuery.data?.find((b) => b.id === signal.protectsBlockId);
                return (
                  <Card key={signal.id} className="group">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          {/* Signal head visualization */}
                          <div className="w-8 h-16 bg-muted rounded-lg flex flex-col items-center justify-center gap-1 p-1">
                            {signal.type === "4_aspect" && (
                              <div className={`w-3 h-3 rounded-full ${signal.aspect === "double_yellow" ? "bg-yellow-400" : "bg-muted-foreground/20"}`} />
                            )}
                            {(signal.type === "3_aspect" || signal.type === "4_aspect") && (
                              <div className={`w-3 h-3 rounded-full ${signal.aspect === "yellow" || signal.aspect === "double_yellow" ? "bg-yellow-500" : "bg-muted-foreground/20"}`} />
                            )}
                            <div className={`w-3 h-3 rounded-full ${signal.aspect === "green" ? "bg-green-500" : "bg-muted-foreground/20"}`} />
                            <div className={`w-3 h-3 rounded-full ${signal.aspect === "red" || !signal.aspect ? "bg-red-500" : "bg-muted-foreground/20"}`} />
                          </div>
                          <div>
                            <h4 className="font-medium">{signal.name}</h4>
                            <p className="text-xs text-muted-foreground mt-0.5">
                              {getTypeLabel(signal.type)}
                              {protectedBlock ? ` · Protects: ${protectedBlock.name}` : ""}
                              {signal.autoClear ? " · Auto-clear" : ""}
                            </p>
                            {signal.dccAddress && (
                              <p className="text-xs text-muted-foreground">DCC #{signal.dccAddress}</p>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={`inline-flex items-center gap-1.5 text-xs px-2 py-1 rounded ${
                            signal.aspect === "green" ? "bg-green-500/10 text-green-500" :
                            signal.aspect === "yellow" || signal.aspect === "double_yellow" ? "bg-yellow-500/10 text-yellow-500" :
                            "bg-red-500/10 text-red-500"
                          }`}>
                            <div className={`w-2 h-2 rounded-full ${getAspectColor(signal.aspect)}`} />
                            {signal.aspect || "red"}
                          </span>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="opacity-0 group-hover:opacity-100 transition-opacity"
                            onClick={() => openOverride(signal)}
                            title="Manual override"
                          >
                            <Hand className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="opacity-0 group-hover:opacity-100 transition-opacity text-destructive hover:text-destructive"
                            onClick={() => deleteMutation.mutate({ id: signal.id })}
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

        {/* Manual Override Dialog */}
        <Dialog open={overrideOpen} onOpenChange={(open) => { setOverrideOpen(open); if (!open) setOverrideSignal(null); }}>
          <DialogContent className="max-w-sm">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Hand className="h-4 w-4" />
                Manual Override: {overrideSignal?.name}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-4">
              <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/20">
                <p className="text-xs text-amber-500 font-medium">Warning: Manual Override</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Manually changing a signal aspect bypasses automatic protection logic. Use with caution — ensure the route ahead is clear before setting a proceed aspect.
                </p>
              </div>
              <div className="space-y-2">
                <Label>Set Aspect</Label>
                <div className="grid grid-cols-1 gap-2">
                  {overrideSignal && getAvailableAspects(overrideSignal.type).map((opt) => (
                    <button
                      key={opt.value}
                      onClick={() => setOverrideAspect(opt.value)}
                      className={`flex items-center gap-3 px-4 py-3 rounded-lg border text-sm transition-colors ${
                        overrideAspect === opt.value
                          ? "bg-primary/10 border-primary/30 text-primary"
                          : "bg-muted/50 border-transparent hover:bg-muted"
                      }`}
                    >
                      <div className={`w-4 h-4 rounded-full ${getAspectColor(opt.value)}`} />
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
              <Button
                className="w-full"
                onClick={() => {
                  if (overrideSignal) {
                    updateMutation.mutate({ id: overrideSignal.id, aspect: overrideAspect as "red" | "yellow" | "double_yellow" | "green" });
                  }
                }}
                disabled={updateMutation.isPending}
              >
                {updateMutation.isPending ? "Applying..." : "Apply Override"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  );
}
