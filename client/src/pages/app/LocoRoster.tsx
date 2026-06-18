import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { trpc } from "@/lib/trpc";
import { ArrowLeft, Plus, Train, Trash2, Edit } from "lucide-react";
import { useState } from "react";
import { useLocation, useParams } from "wouter";
import AppLayout from "./AppLayout";

export default function LocoRoster() {
  const params = useParams<{ id: string }>();
  const layoutId = parseInt(params.id || "0");
  const [, setLocation] = useLocation();
  const { user } = useAuth();

  const [addOpen, setAddOpen] = useState(false);
  const [name, setName] = useState("");
  const [mode, setMode] = useState<"dcc" | "dc">("dcc");
  const [dccAddress, setDccAddress] = useState("");
  const [manufacturer, setManufacturer] = useState("");
  const [model, setModel] = useState("");

  const layoutQuery = trpc.layouts.get.useQuery({ id: layoutId }, { enabled: !!user && layoutId > 0 });
  const locosQuery = trpc.locos.list.useQuery({ layoutId }, { enabled: !!user && layoutId > 0 });
  const createMutation = trpc.locos.create.useMutation({
    onSuccess: () => {
      locosQuery.refetch();
      setAddOpen(false);
      setName("");
      setDccAddress("");
      setManufacturer("");
      setModel("");
    },
  });
  const deleteMutation = trpc.locos.delete.useMutation({
    onSuccess: () => locosQuery.refetch(),
  });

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
            <h2 className="font-semibold">Loco Roster</h2>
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
                Add Loco
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add Locomotive</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-4">
                <div className="space-y-2">
                  <Label>Name</Label>
                  <Input placeholder="e.g., Class 66 EWS" value={name} onChange={(e) => setName(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>Control Mode</Label>
                  <Select value={mode} onValueChange={(v) => setMode(v as any)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="dcc">DCC (Digital)</SelectItem>
                      <SelectItem value="dc">DC (Analogue)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {mode === "dcc" && (
                  <div className="space-y-2">
                    <Label>DCC Address</Label>
                    <Input type="number" placeholder="e.g., 3" value={dccAddress} onChange={(e) => setDccAddress(e.target.value)} />
                  </div>
                )}
                <div className="space-y-2">
                  <Label>Manufacturer</Label>
                  <Input placeholder="e.g., Dapol, Graham Farish" value={manufacturer} onChange={(e) => setManufacturer(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>Model</Label>
                  <Input placeholder="e.g., N Gauge Class 66" value={model} onChange={(e) => setModel(e.target.value)} />
                </div>
                <Button
                  className="w-full"
                  onClick={() => createMutation.mutate({
                    layoutId,
                    name,
                    mode,
                    dccAddress: dccAddress ? parseInt(dccAddress) : null,
                    manufacturer: manufacturer || undefined,
                    model: model || undefined,
                  })}
                  disabled={!name.trim() || createMutation.isPending}
                >
                  {createMutation.isPending ? "Adding..." : "Add Locomotive"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <div className="flex-1 overflow-auto p-6">
          {locosQuery.isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3].map((i) => <Skeleton key={i} className="h-32 rounded-xl" />)}
            </div>
          ) : locosQuery.data?.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16">
              <Train className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">No locomotives yet</h3>
              <p className="text-muted-foreground text-center max-w-sm mb-6">
                Add your locomotives to control them from the control panel.
              </p>
              <Button onClick={() => setAddOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add your first loco
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {locosQuery.data?.map((loco) => (
                <Card key={loco.id} className="group">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                          <Train className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                          <h4 className="font-medium text-sm">{loco.name}</h4>
                          <p className="text-xs text-muted-foreground">
                            {loco.mode.toUpperCase()}
                            {loco.dccAddress ? ` · Address ${loco.dccAddress}` : ""}
                          </p>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="opacity-0 group-hover:opacity-100 transition-opacity text-destructive hover:text-destructive"
                        onClick={() => deleteMutation.mutate({ id: loco.id })}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                    {(loco.manufacturer || loco.model) && (
                      <p className="text-xs text-muted-foreground mt-3 pl-[52px]">
                        {[loco.manufacturer, loco.model].filter(Boolean).join(" · ")}
                      </p>
                    )}
                    <div className="flex items-center gap-2 mt-3 pl-[52px]">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                        loco.currentSpeed === 0
                          ? "bg-muted text-muted-foreground"
                          : "bg-primary/10 text-primary"
                      }`}>
                        Speed: {loco.currentSpeed || 0}/{loco.maxSpeed || 128}
                      </span>
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs bg-muted text-muted-foreground">
                        {loco.direction || "forward"}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
