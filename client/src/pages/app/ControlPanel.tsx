import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import { Skeleton } from "@/components/ui/skeleton";
import { trpc } from "@/lib/trpc";
import {
  ArrowLeft,
  ArrowDown,
  ArrowUp,
  CircleStop,
  Gauge,
  Route,
  Signal,
  Layers,
  Train,
  AlertTriangle,
  Play,
  Pause,
} from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { useLocation, useParams } from "wouter";
import AppLayout from "./AppLayout";

export default function ControlPanel() {
  const params = useParams<{ id: string }>();
  const layoutId = parseInt(params.id || "0");
  const [, setLocation] = useLocation();
  const { user } = useAuth();

  const layoutQuery = trpc.layouts.get.useQuery({ id: layoutId }, { enabled: !!user && layoutId > 0 });
  const locosQuery = trpc.locos.list.useQuery({ layoutId }, { enabled: !!user && layoutId > 0 });
  const blocksQuery = trpc.blocks.list.useQuery({ layoutId }, { enabled: !!user && layoutId > 0 });
  const signalsQuery = trpc.signals.list.useQuery({ layoutId }, { enabled: !!user && layoutId > 0 });
  const routesQuery = trpc.routes.list.useQuery({ layoutId }, { enabled: !!user && layoutId > 0 });

  const setSpeedMutation = trpc.locos.setSpeed.useMutation({
    onSuccess: () => locosQuery.refetch(),
  });
  const emergencyStopMutation = trpc.locos.emergencyStop.useMutation({
    onSuccess: () => locosQuery.refetch(),
  });
  const setRouteMutation = trpc.routes.setRoute.useMutation({
    onSuccess: () => {
      routesQuery.refetch();
      blocksQuery.refetch();
    },
  });
  const unsetRouteMutation = trpc.routes.unsetRoute.useMutation({
    onSuccess: () => {
      routesQuery.refetch();
      blocksQuery.refetch();
    },
  });

  const [selectedLoco, setSelectedLoco] = useState<number | null>(null);
  const [simRunning, setSimRunning] = useState(false);
  const [simPositions, setSimPositions] = useState<Record<number, number>>({});
  const simInterval = useRef<NodeJS.Timeout | null>(null);

  const activeLoco = locosQuery.data?.find((l) => l.id === selectedLoco);

  // Simulation: animate loco positions through blocks
  useEffect(() => {
    if (simRunning && locosQuery.data && blocksQuery.data && blocksQuery.data.length > 0) {
      simInterval.current = setInterval(() => {
        setSimPositions((prev) => {
          const next = { ...prev };
          locosQuery.data?.forEach((loco) => {
            if ((loco.currentSpeed || 0) > 0) {
              const currentPos = prev[loco.id] || 0;
              const blockCount = blocksQuery.data!.length;
              const speed = Math.min(loco.currentSpeed || 0, 10);
              next[loco.id] = (currentPos + speed * 0.5) % (blockCount * 100);
            }
          });
          return next;
        });
      }, 200);
    } else {
      if (simInterval.current) {
        clearInterval(simInterval.current);
        simInterval.current = null;
      }
    }
    return () => {
      if (simInterval.current) clearInterval(simInterval.current);
    };
  }, [simRunning, locosQuery.data, blocksQuery.data]);

  return (
    <AppLayout>
      <div className="flex flex-col h-full">
        {/* Header - tablet optimised */}
        <div className="h-14 border-b border-border flex items-center justify-between px-3 md:px-4 bg-card shrink-0">
          <div className="flex items-center gap-2 md:gap-3">
            <Button variant="ghost" size="sm" onClick={() => setLocation(`/app/layout/${layoutId}`)} className="hidden md:flex">
              <ArrowLeft className="h-4 w-4 mr-1" />
              Back
            </Button>
            <Button variant="ghost" size="icon" onClick={() => setLocation(`/app/layout/${layoutId}`)} className="md:hidden h-8 w-8">
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div className="h-6 w-px bg-border hidden md:block" />
            <Gauge className="h-4 w-4 text-primary" />
            <h2 className="font-semibold text-sm md:text-base">Control Panel</h2>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSimRunning(!simRunning)}
              className="gap-1.5 text-xs"
            >
              {simRunning ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
              <span className="hidden sm:inline">{simRunning ? "Pause Sim" : "Run Sim"}</span>
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={() => emergencyStopMutation.mutate({ layoutId })}
              disabled={emergencyStopMutation.isPending}
              className="gap-1.5"
            >
              <CircleStop className="h-4 w-4" />
              <span className="hidden sm:inline">EMERGENCY STOP</span>
              <span className="sm:hidden">STOP</span>
            </Button>
          </div>
        </div>

        {/* Main control area - responsive grid for tablet */}
        <div className="flex-1 overflow-auto p-3 md:p-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4 max-w-7xl mx-auto">
            {/* Throttle section */}
            <div className="space-y-3 md:space-y-4">
              <Card>
                <CardHeader className="pb-2 md:pb-3">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Train className="h-4 w-4" />
                    Throttle
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 md:space-y-4">
                  {/* Loco selector */}
                  <div className="space-y-2">
                    <label className="text-xs text-muted-foreground">Select Locomotive</label>
                    <div className="grid grid-cols-1 gap-1.5">
                      {locosQuery.data?.map((loco) => (
                        <button
                          key={loco.id}
                          onClick={() => setSelectedLoco(loco.id)}
                          className={`text-left px-3 py-2.5 md:py-2 rounded-lg text-sm transition-colors ${
                            selectedLoco === loco.id
                              ? "bg-primary/10 text-primary border border-primary/30"
                              : "bg-muted/50 hover:bg-muted text-foreground"
                          }`}
                        >
                          <span className="font-medium">{loco.name}</span>
                          <span className="text-xs text-muted-foreground ml-2">
                            {loco.mode === "dcc" ? `#${loco.dccAddress}` : "DC"}
                          </span>
                          {(loco.currentSpeed || 0) > 0 && (
                            <span className="text-xs text-primary ml-2">
                              {loco.direction === "forward" ? "▲" : "▼"} {loco.currentSpeed}
                            </span>
                          )}
                        </button>
                      ))}
                      {(!locosQuery.data || locosQuery.data.length === 0) && (
                        <p className="text-xs text-muted-foreground py-4 text-center">
                          No locos added yet
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Speed control */}
                  {activeLoco && (
                    <div className="space-y-4 pt-2 border-t border-border">
                      <div className="text-center">
                        <p className="text-4xl md:text-3xl font-bold text-foreground">{activeLoco.currentSpeed || 0}</p>
                        <p className="text-xs text-muted-foreground">/ {activeLoco.maxSpeed || 128} steps</p>
                      </div>
                      <Slider
                        value={[activeLoco.currentSpeed || 0]}
                        max={activeLoco.maxSpeed || 128}
                        step={1}
                        onValueChange={([speed]) => {
                          setSpeedMutation.mutate({ id: activeLoco.id, speed });
                        }}
                        className="py-4 md:py-2"
                      />
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="default"
                          className="flex-1 h-11 md:h-9"
                          onClick={() => setSpeedMutation.mutate({
                            id: activeLoco.id,
                            speed: activeLoco.currentSpeed || 0,
                            direction: activeLoco.direction === "forward" ? "reverse" : "forward",
                          })}
                        >
                          {activeLoco.direction === "forward" ? (
                            <><ArrowUp className="h-4 w-4 mr-1" /> Forward</>
                          ) : (
                            <><ArrowDown className="h-4 w-4 mr-1" /> Reverse</>
                          )}
                        </Button>
                        <Button
                          variant="destructive"
                          size="default"
                          className="h-11 md:h-9"
                          onClick={() => setSpeedMutation.mutate({ id: activeLoco.id, speed: 0 })}
                        >
                          Stop
                        </Button>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Routes & Signals */}
            <div className="space-y-3 md:space-y-4">
              {/* Routes */}
              <Card>
                <CardHeader className="pb-2 md:pb-3">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Route className="h-4 w-4" />
                    Routes
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {routesQuery.data?.map((route) => (
                      <div key={route.id} className="flex items-center justify-between px-3 py-2.5 md:py-2 rounded-lg bg-muted/50">
                        <div className="flex items-center gap-2">
                          <div
                            className="w-3 h-3 rounded-full"
                            style={{ backgroundColor: route.color || "#3b82f6" }}
                          />
                          <span className="text-sm font-medium">{route.name}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <span className={`text-xs px-2 py-0.5 rounded ${
                            route.state === "set" ? "bg-green-500/10 text-green-500" :
                            route.state === "locked" ? "bg-amber-500/10 text-amber-500" :
                            "bg-muted text-muted-foreground"
                          }`}>
                            {route.state || "unset"}
                          </span>
                          {route.state === "unset" || route.state === null ? (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 md:h-7 px-3 md:px-2 text-xs"
                              onClick={() => setRouteMutation.mutate({ id: route.id })}
                            >
                              Set
                            </Button>
                          ) : (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 md:h-7 px-3 md:px-2 text-xs"
                              onClick={() => unsetRouteMutation.mutate({ id: route.id })}
                            >
                              Clear
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                    {(!routesQuery.data || routesQuery.data.length === 0) && (
                      <p className="text-xs text-muted-foreground text-center py-4">No routes configured</p>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Signals */}
              <Card>
                <CardHeader className="pb-2 md:pb-3">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Signal className="h-4 w-4" />
                    Signals
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-2">
                    {signalsQuery.data?.map((signal) => (
                      <div key={signal.id} className="flex items-center gap-2 px-2.5 py-2 md:py-1.5 rounded bg-muted/50">
                        <div className={`w-3 h-3 rounded-full shrink-0 ${
                          signal.aspect === "green" ? "bg-green-500" :
                          signal.aspect === "yellow" || signal.aspect === "double_yellow" ? "bg-yellow-500" :
                          "bg-red-500"
                        }`} />
                        <span className="text-xs truncate">{signal.name}</span>
                      </div>
                    ))}
                    {(!signalsQuery.data || signalsQuery.data.length === 0) && (
                      <p className="text-xs text-muted-foreground text-center py-4 col-span-2">No signals configured</p>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Block occupancy & Simulation */}
            <div className="md:col-span-2 lg:col-span-1 space-y-3 md:space-y-4">
              <Card>
                <CardHeader className="pb-2 md:pb-3">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Layers className="h-4 w-4" />
                    Block Occupancy
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {blocksQuery.data?.map((block) => {
                      // Check if any loco is simulated in this block
                      const blockIndex = blocksQuery.data!.indexOf(block);
                      const locoInBlock = simRunning && locosQuery.data?.find((loco) => {
                        const pos = simPositions[loco.id] || 0;
                        const locoBlockIndex = Math.floor(pos / 100);
                        return locoBlockIndex === blockIndex && (loco.currentSpeed || 0) > 0;
                      });

                      return (
                        <div key={block.id} className="flex items-center justify-between px-3 py-2.5 md:py-2 rounded-lg bg-muted/50">
                          <div className="flex items-center gap-2">
                            <div
                              className={`w-3 h-3 rounded-full ${
                                locoInBlock ? "bg-blue-500 animate-pulse" :
                                block.state === "occupied" ? "bg-red-500 animate-pulse" :
                                block.state === "reserved" ? "bg-amber-500" :
                                block.state === "fault" ? "bg-red-500" :
                                "bg-green-500"
                              }`}
                            />
                            <span className="text-sm">{block.name}</span>
                            {locoInBlock && (
                              <span className="text-xs text-blue-400 font-medium">
                                [{locoInBlock.name}]
                              </span>
                            )}
                          </div>
                          <span className={`text-xs px-2 py-0.5 rounded ${
                            locoInBlock ? "bg-blue-500/10 text-blue-500" :
                            block.state === "occupied" ? "bg-red-500/10 text-red-500" :
                            block.state === "reserved" ? "bg-amber-500/10 text-amber-500" :
                            block.state === "fault" ? "bg-red-500/10 text-red-500" :
                            "bg-green-500/10 text-green-500"
                          }`}>
                            {locoInBlock ? "sim" : (block.state || "clear")}
                          </span>
                        </div>
                      );
                    })}
                    {(!blocksQuery.data || blocksQuery.data.length === 0) && (
                      <p className="text-xs text-muted-foreground text-center py-4">No blocks configured</p>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Simulation status */}
              <Card className={`border-amber-500/30 ${simRunning ? "bg-blue-500/5 border-blue-500/30" : "bg-amber-500/5"}`}>
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    {simRunning ? (
                      <Play className="h-4 w-4 text-blue-500 mt-0.5 shrink-0" />
                    ) : (
                      <AlertTriangle className="h-4 w-4 text-amber-500 mt-0.5 shrink-0" />
                    )}
                    <div>
                      <p className={`text-sm font-medium ${simRunning ? "text-blue-500" : "text-amber-500"}`}>
                        {simRunning ? "Simulation Running" : "Simulation Mode"}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {simRunning
                          ? "Locos with speed > 0 are moving through blocks. Set loco speeds to see animated movement in the block display."
                          : "No hardware connected. Press 'Run Sim' to visualise train movement through blocks. Connect a Raspberry Pi for live control."
                        }
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
