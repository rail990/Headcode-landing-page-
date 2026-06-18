import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { trpc } from "@/lib/trpc";
import {
  ArrowLeft,
  Circle,
  Gauge,
  GitBranch,
  Layers,
  MousePointer2,
  Plus,
  Route,
  Signal,
  Square,
  Train,
  Trash2,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useParams } from "wouter";
import AppLayout from "./AppLayout";

type Tool = "select" | "straight" | "curve" | "point_left" | "point_right" | "buffer" | "signal" | "block";

interface CanvasItem {
  id: string;
  type: string;
  x: number;
  y: number;
  rotation: number;
  dbId?: number;
}

const GRID_SIZE = 40;

export default function LayoutEditor() {
  const params = useParams<{ id: string }>();
  const layoutId = parseInt(params.id || "0");
  const [, setLocation] = useLocation();
  const { user } = useAuth();

  const [activeTool, setActiveTool] = useState<Tool>("select");
  const [zoom, setZoom] = useState(1);
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });
  const [canvasItems, setCanvasItems] = useState<CanvasItem[]>([]);
  const [selectedItem, setSelectedItem] = useState<string | null>(null);
  const canvasRef = useRef<HTMLDivElement>(null);

  const layoutQuery = trpc.layouts.get.useQuery({ id: layoutId }, { enabled: !!user && layoutId > 0 });
  const tracksQuery = trpc.tracks.list.useQuery({ layoutId }, { enabled: !!user && layoutId > 0 });
  const createTrackMutation = trpc.tracks.create.useMutation({
    onSuccess: () => tracksQuery.refetch(),
  });
  const deleteTrackMutation = trpc.tracks.delete.useMutation({
    onSuccess: () => tracksQuery.refetch(),
  });

  // Load tracks from DB into canvas
  useEffect(() => {
    if (tracksQuery.data) {
      setCanvasItems(
        tracksQuery.data.map((t) => ({
          id: `track-${t.id}`,
          type: t.type,
          x: t.x,
          y: t.y,
          rotation: t.rotation || 0,
          dbId: t.id,
        }))
      );
    }
  }, [tracksQuery.data]);

  const handleCanvasClick = useCallback(
    (e: React.MouseEvent) => {
      if (activeTool === "select" || isPanning) return;

      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect) return;

      const rawX = (e.clientX - rect.left - panOffset.x) / zoom;
      const rawY = (e.clientY - rect.top - panOffset.y) / zoom;

      // Snap to grid
      const x = Math.round(rawX / GRID_SIZE) * GRID_SIZE;
      const y = Math.round(rawY / GRID_SIZE) * GRID_SIZE;

      if (activeTool === "signal" || activeTool === "block") {
        // These are handled by their own managers
        return;
      }

      // Create track segment
      createTrackMutation.mutate({
        layoutId,
        type: activeTool as any,
        x,
        y,
        rotation: 0,
      });
    },
    [activeTool, isPanning, panOffset, zoom, layoutId, createTrackMutation]
  );

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (e.button === 1 || (e.button === 0 && activeTool === "select" && !selectedItem)) {
        setIsPanning(true);
        setPanStart({ x: e.clientX - panOffset.x, y: e.clientY - panOffset.y });
      }
    },
    [activeTool, panOffset, selectedItem]
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (isPanning) {
        setPanOffset({ x: e.clientX - panStart.x, y: e.clientY - panStart.y });
      }
    },
    [isPanning, panStart]
  );

  const handleMouseUp = useCallback(() => {
    setIsPanning(false);
  }, []);

  const handleDeleteSelected = useCallback(() => {
    if (!selectedItem) return;
    const item = canvasItems.find((i) => i.id === selectedItem);
    if (item?.dbId) {
      deleteTrackMutation.mutate({ id: item.dbId });
    }
    setSelectedItem(null);
  }, [selectedItem, canvasItems, deleteTrackMutation]);

  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.1 : 0.1;
    setZoom((z) => Math.max(0.3, Math.min(3, z + delta)));
  }, []);

  const tools = useMemo(
    () => [
      { id: "select" as Tool, icon: MousePointer2, label: "Select" },
      { id: "straight" as Tool, icon: Square, label: "Straight Track" },
      { id: "curve" as Tool, icon: Circle, label: "Curved Track" },
      { id: "point_left" as Tool, icon: GitBranch, label: "Left Point" },
      { id: "point_right" as Tool, icon: GitBranch, label: "Right Point" },
      { id: "buffer" as Tool, icon: Square, label: "Buffer Stop" },
    ],
    []
  );

  if (layoutQuery.isLoading) {
    return (
      <AppLayout>
        <div className="p-6">
          <Skeleton className="h-[calc(100vh-3rem)] rounded-xl" />
        </div>
      </AppLayout>
    );
  }

  if (!layoutQuery.data) {
    return (
      <AppLayout>
        <div className="p-6 flex items-center justify-center h-full">
          <p className="text-muted-foreground">Layout not found</p>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="flex flex-col h-full">
        {/* Header bar */}
        <div className="h-14 border-b border-border flex items-center justify-between px-4 bg-card shrink-0">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" onClick={() => setLocation("/app")}>
              <ArrowLeft className="h-4 w-4 mr-1" />
              Back
            </Button>
            <div className="h-6 w-px bg-border" />
            <h2 className="font-semibold">{layoutQuery.data.name}</h2>
            <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded">
              {layoutQuery.data.mode.toUpperCase()} · {layoutQuery.data.gauge}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => setLocation(`/app/layout/${layoutId}/blocks`)}>
              <Layers className="h-4 w-4 mr-1" />
              Blocks
            </Button>
            <Button variant="outline" size="sm" onClick={() => setLocation(`/app/layout/${layoutId}/signals`)}>
              <Signal className="h-4 w-4 mr-1" />
              Signals
            </Button>
            <Button variant="outline" size="sm" onClick={() => setLocation(`/app/layout/${layoutId}/routes`)}>
              <Route className="h-4 w-4 mr-1" />
              Routes
            </Button>
            <Button variant="outline" size="sm" onClick={() => setLocation(`/app/layout/${layoutId}/locos`)}>
              <Train className="h-4 w-4 mr-1" />
              Locos
            </Button>
            <div className="h-6 w-px bg-border" />
            <Button variant="default" size="sm" onClick={() => setLocation(`/app/layout/${layoutId}/control`)}>
              <Gauge className="h-4 w-4 mr-1" />
              Control Panel
            </Button>
          </div>
        </div>

        <div className="flex flex-1 overflow-hidden">
          {/* Tool palette */}
          <div className="w-14 border-r border-border flex flex-col items-center py-3 gap-1 bg-card shrink-0">
            {tools.map((tool) => (
              <button
                key={tool.id}
                onClick={() => setActiveTool(tool.id)}
                className={`w-10 h-10 rounded-lg flex items-center justify-center transition-colors ${
                  activeTool === tool.id
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground hover:bg-accent"
                }`}
                title={tool.label}
              >
                <tool.icon className="h-4 w-4" style={tool.id === "point_right" ? { transform: "scaleX(-1)" } : undefined} />
              </button>
            ))}
            <div className="h-px w-8 bg-border my-2" />
            <button
              onClick={() => setZoom((z) => Math.min(3, z + 0.2))}
              className="w-10 h-10 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
              title="Zoom In"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
            <button
              onClick={() => setZoom((z) => Math.max(0.3, z - 0.2))}
              className="w-10 h-10 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
              title="Zoom Out"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            {selectedItem && (
              <>
                <div className="h-px w-8 bg-border my-2" />
                <button
                  onClick={handleDeleteSelected}
                  className="w-10 h-10 rounded-lg flex items-center justify-center text-destructive hover:bg-destructive/10 transition-colors"
                  title="Delete Selected"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </>
            )}
          </div>

          {/* Canvas */}
          <div
            ref={canvasRef}
            className="flex-1 overflow-hidden cursor-crosshair relative bg-[oklch(0.08_0.005_260)]"
            onClick={handleCanvasClick}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            onWheel={handleWheel}
            style={{ cursor: activeTool === "select" ? (isPanning ? "grabbing" : "default") : "crosshair" }}
          >
            {/* Grid */}
            <div
              className="absolute inset-0"
              style={{
                transform: `translate(${panOffset.x}px, ${panOffset.y}px) scale(${zoom})`,
                transformOrigin: "0 0",
              }}
            >
              {/* Grid dots */}
              <svg className="absolute inset-0 w-[4000px] h-[4000px] pointer-events-none" style={{ left: "-2000px", top: "-2000px" }}>
                <defs>
                  <pattern id="grid" width={GRID_SIZE} height={GRID_SIZE} patternUnits="userSpaceOnUse">
                    <circle cx={GRID_SIZE / 2} cy={GRID_SIZE / 2} r="1" fill="oklch(0.25 0.005 260)" />
                  </pattern>
                </defs>
                <rect width="100%" height="100%" fill="url(#grid)" />
              </svg>

              {/* Track items */}
              {canvasItems.map((item) => (
                <div
                  key={item.id}
                  className={`absolute w-10 h-10 flex items-center justify-center rounded transition-all ${
                    selectedItem === item.id
                      ? "ring-2 ring-primary bg-primary/20"
                      : "hover:bg-accent/30"
                  }`}
                  style={{
                    left: item.x - 20,
                    top: item.y - 20,
                    transform: `rotate(${item.rotation}deg)`,
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (activeTool === "select") {
                      setSelectedItem(item.id === selectedItem ? null : item.id);
                    }
                  }}
                >
                  {item.type === "straight" && (
                    <div className="w-8 h-1.5 bg-amber-400 rounded-full" />
                  )}
                  {item.type === "curve" && (
                    <div className="w-8 h-8 border-2 border-amber-400 rounded-full border-b-transparent border-l-transparent" />
                  )}
                  {(item.type === "point_left" || item.type === "point_right") && (
                    <GitBranch className="h-5 w-5 text-amber-400" style={item.type === "point_right" ? { transform: "scaleX(-1)" } : undefined} />
                  )}
                  {item.type === "buffer" && (
                    <div className="w-2 h-6 bg-red-400 rounded" />
                  )}
                  {item.type === "crossover" && (
                    <div className="w-8 h-8 relative">
                      <div className="absolute top-1/2 left-0 right-0 h-1.5 bg-amber-400 rounded-full -translate-y-1/2" />
                      <div className="absolute left-1/2 top-0 bottom-0 w-1.5 bg-amber-400 rounded-full -translate-x-1/2" />
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Zoom indicator */}
            <div className="absolute bottom-4 right-4 bg-card/90 backdrop-blur-sm px-3 py-1.5 rounded-lg text-xs text-muted-foreground border border-border">
              {Math.round(zoom * 100)}%
            </div>

            {/* Empty state */}
            {canvasItems.length === 0 && !tracksQuery.isLoading && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="text-center">
                  <p className="text-muted-foreground text-sm">Click on the canvas to place track segments</p>
                  <p className="text-muted-foreground/60 text-xs mt-1">Select a tool from the left palette</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
