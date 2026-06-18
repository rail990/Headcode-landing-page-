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
import { ArrowLeft, Layers, Plus, ShieldCheck, Trash2 } from "lucide-react";
import { useState } from "react";
import { useLocation, useParams } from "wouter";
import AppLayout from "./AppLayout";

export default function BlockManager() {
  const params = useParams<{ id: string }>();
  const layoutId = parseInt(params.id || "0");
  const [, setLocation] = useLocation();
  const { user } = useAuth();

  const [addOpen, setAddOpen] = useState(false);
  const [name, setName] = useState("");
  const [detectionMethod, setDetectionMethod] = useState<"current_sensing" | "ir_sensor" | "reed_switch" | "manual">("current_sensing");
  const [brakingDistance, setBrakingDistance] = useState("2");
  const [speedLimit, setSpeedLimit] = useState("0");
  const [allowShuntOverride, setAllowShuntOverride] = useState(false);

  const layoutQuery = trpc.layouts.get.useQuery({ id: layoutId }, { enabled: !!user && layoutId > 0 });
  const blocksQuery = trpc.blocks.list.useQuery({ layoutId }, { enabled: !!user && layoutId > 0 });

  const createMutation = trpc.blocks.create.useMutation({
    onSuccess: () => {
      blocksQuery.refetch();
      setAddOpen(false);
      setName("");
    },
  });
  const deleteMutation = trpc.blocks.delete.useMutation({
    onSuccess: () => blocksQuery.refetch(),
  });

  const getStateColor = (state: string | null) => {
    switch (state) {
      case "occupied": return "bg-red-500";
      case "reserved": return "bg-amber-500";
      case "fault": return "bg-red-500";
      default: return "bg-green-500";
    }
  };

  const getDetectionLabel = (method: string) => {
    switch (method) {
      case "current_sensing": return "Current Sensing";
      case "ir_sensor": return "IR Sensor";
      case "reed_switch": return "Reed Switch";
      case "manual": return "Manual";
      default: return method;
    }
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
            <Layers className="h-4 w-4 text-primary" />
            <h2 className="font-semibold">Block Management</h2>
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
                Add Block
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add Block</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-4">
                <div className="space-y-2">
                  <Label>Block Name</Label>
                  <Input placeholder="e.g., Block A - Down Main" value={name} onChange={(e) => setName(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>Detection Method</Label>
                  <Select value={detectionMethod} onValueChange={(v) => setDetectionMethod(v as any)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="current_sensing">Current Sensing (recommended)</SelectItem>
                      <SelectItem value="ir_sensor">IR Sensor</SelectItem>
                      <SelectItem value="reed_switch">Reed Switch</SelectItem>
                      <SelectItem value="manual">Manual (no hardware)</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    Current sensing detects any rolling stock. IR and reed switches need specific placement.
                  </p>
                </div>

                <div className="border border-border rounded-lg p-4 space-y-4">
                  <div className="flex items-center gap-2 mb-2">
                    <ShieldCheck className="h-4 w-4 text-primary" />
                    <Label className="text-sm font-medium">Crash Protection Settings</Label>
                  </div>
                  <div className="space-y-2">
                    <Label>Braking Distance (track segments)</Label>
                    <Input
                      type="number"
                      placeholder="2"
                      value={brakingDistance}
                      onChange={(e) => setBrakingDistance(e.target.value)}
                    />
                    <p className="text-xs text-muted-foreground">
                      Number of track segments before a red signal where braking begins. Higher = earlier braking.
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Label>Speed Limit (0 = no limit)</Label>
                    <Input
                      type="number"
                      placeholder="0"
                      value={speedLimit}
                      onChange={(e) => setSpeedLimit(e.target.value)}
                    />
                    <p className="text-xs text-muted-foreground">
                      Maximum speed steps allowed in this block. Set to 0 for unrestricted.
                    </p>
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Allow Shunt Override</Label>
                      <p className="text-xs text-muted-foreground">Allow manual override for shunting moves</p>
                    </div>
                    <Switch checked={allowShuntOverride} onCheckedChange={setAllowShuntOverride} />
                  </div>
                </div>

                <Button
                  className="w-full"
                  onClick={() => createMutation.mutate({
                    layoutId,
                    name,
                    detectionMethod,
                    brakingDistance: parseInt(brakingDistance) || 2,
                    speedLimit: parseInt(speedLimit) || 0,
                    allowShuntOverride,
                  })}
                  disabled={!name.trim() || createMutation.isPending}
                >
                  {createMutation.isPending ? "Adding..." : "Add Block"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <div className="flex-1 overflow-auto p-6">
          {blocksQuery.isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => <Skeleton key={i} className="h-20 rounded-xl" />)}
            </div>
          ) : blocksQuery.data?.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16">
              <Layers className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">No blocks yet</h3>
              <p className="text-muted-foreground text-center max-w-sm mb-6">
                Blocks divide your layout into sections. Each block can detect train occupancy and provide crash protection by automatically stopping trains before collisions.
              </p>
              <Button onClick={() => setAddOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add your first block
              </Button>
            </div>
          ) : (
            <div className="space-y-3 max-w-3xl">
              {blocksQuery.data?.map((block) => (
                <Card key={block.id} className="group">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                        <div className={`w-4 h-4 rounded-full ${getStateColor(block.state)} ${block.state === "occupied" ? "animate-pulse" : ""}`} />
                        <div>
                          <h4 className="font-medium flex items-center gap-2">
                            {block.name}
                            {block.brakingDistance && block.brakingDistance > 0 && (
                              <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                            )}
                          </h4>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {getDetectionLabel(block.detectionMethod || "none")}
                            {block.brakingDistance ? ` · Braking: ${block.brakingDistance} segments` : ""}
                            {block.speedLimit ? ` · Limit: ${block.speedLimit} steps` : ""}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`text-xs px-2 py-1 rounded ${
                          block.state === "occupied" ? "bg-red-500/10 text-red-500" :
                          block.state === "reserved" ? "bg-amber-500/10 text-amber-500" :
                          block.state === "fault" ? "bg-red-500/10 text-red-500" :
                          "bg-green-500/10 text-green-500"
                        }`}>
                          {block.state || "clear"}
                        </span>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="opacity-0 group-hover:opacity-100 transition-opacity text-destructive hover:text-destructive"
                          onClick={() => deleteMutation.mutate({ id: block.id })}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}

              {/* Crash protection summary */}
              {blocksQuery.data && blocksQuery.data.length > 0 && (
                <Card className="border-primary/20 bg-primary/5 mt-6">
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      <ShieldCheck className="h-5 w-5 text-primary mt-0.5 shrink-0" />
                      <div>
                        <p className="text-sm font-medium text-primary">Crash Protection Summary</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {blocksQuery.data.filter((b) => b.brakingDistance && b.brakingDistance > 0).length} of {blocksQuery.data.length} blocks have braking distance configured.
                          {blocksQuery.data.filter((b) => b.brakingDistance && b.brakingDistance > 0).length === blocksQuery.data.length
                            ? " All blocks are protected."
                            : " Consider setting braking distance on all blocks for maximum safety."}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
