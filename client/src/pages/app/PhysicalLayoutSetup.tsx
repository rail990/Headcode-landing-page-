import { useMemo, useState } from "react";
import { useParams } from "wouter";
import {
  AlertTriangle,
  CheckCircle2,
  GitBranch,
  Play,
  ShieldCheck,
  TrainFront,
  Zap,
} from "lucide-react";
import AppLayout from "./AppLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type {
  PhysicalLayoutTopology,
  TractionMode,
} from "@shared/domain/layoutTopology";
import type { LayoutMode } from "@shared/control/state";

const initialTopology: PhysicalLayoutTopology = {
  layoutId: 0,
  revision: 1,
  name: "Small proof railway",
  mode: "dcc",
  nodes: [
    {
      id: "west",
      kind: "boundary",
      portIds: ["west:p"],
      visual: { x: 70, y: 110, label: "West entry" },
    },
    {
      id: "junction",
      kind: "turnout",
      portIds: ["junction:c", "junction:n", "junction:r"],
      visual: { x: 300, y: 110, label: "T1" },
    },
    {
      id: "east",
      kind: "boundary",
      portIds: ["east:p"],
      visual: { x: 550, y: 110, label: "Main exit" },
    },
    {
      id: "siding-end",
      kind: "buffer_stop",
      portIds: ["siding:p"],
      visual: { x: 510, y: 205, label: "Siding" },
    },
  ],
  ports: [
    { id: "west:p", nodeId: "west" },
    { id: "junction:c", nodeId: "junction" },
    { id: "junction:n", nodeId: "junction" },
    { id: "junction:r", nodeId: "junction" },
    { id: "east:p", nodeId: "east" },
    { id: "siding:p", nodeId: "siding-end" },
  ],
  segments: [
    {
      id: "approach",
      portA: "west:p",
      portB: "junction:c",
      bidirectional: true,
    },
    { id: "main", portA: "junction:n", portB: "east:p", bidirectional: true },
    {
      id: "siding",
      portA: "junction:r",
      portB: "siding:p",
      bidirectional: true,
    },
  ],
  turnouts: [
    {
      id: "T1",
      nodeId: "junction",
      commonPortId: "junction:c",
      normalPortId: "junction:n",
      reversePortId: "junction:r",
      policy: { mode: "proved", commandTimeoutMs: 1500 },
    },
  ],
  crossings: [],
  detectionSections: [
    {
      id: "D1",
      name: "Approach detection",
      segmentIds: ["approach"],
      monitoring: "detected",
    },
    {
      id: "D2",
      name: "Main detection",
      segmentIds: ["main"],
      monitoring: "detected",
    },
    {
      id: "D3",
      name: "Siding detection",
      segmentIds: ["siding"],
      monitoring: "detected",
    },
  ],
  signallingSections: [
    { id: "S1", name: "Approach section", segmentIds: ["approach"] },
    { id: "S2", name: "Main section", segmentIds: ["main"] },
  ],
  powerDistricts: [
    {
      id: "P1",
      name: "Main power district",
      segmentIds: ["approach", "main", "siding"],
      tractionMode: "dcc",
    },
  ],
  protectionZones: [],
  signals: [
    {
      id: "SIG1",
      name: "West starter",
      atPortId: "west:p",
      protectsTowardPortId: "junction:c",
      presentation: "three_aspect",
      visual: { x: 110, y: 80 },
    },
  ],
};

function setupIssues(topology: PhysicalLayoutTopology): string[] {
  const issues: string[] = [];
  if (!topology.segments.length)
    issues.push("Add at least one connected track segment.");
  if (!topology.detectionSections.length)
    issues.push(
      "Define how occupancy will be observed, or mark track as unmonitored."
    );
  if (
    topology.mode !== "hybrid" &&
    topology.powerDistricts.some(
      d =>
        ![topology.mode, "isolated"].includes(
          d.tractionMode as LayoutMode | "isolated"
        )
    )
  )
    issues.push(
      `A power district does not match the layout's ${topology.mode.toUpperCase()} control mode.`
    );
  for (const signal of topology.signals)
    if (!topology.ports.some(port => port.id === signal.atPortId))
      issues.push(`${signal.name} is not anchored to connected track.`);
  for (const turnout of topology.turnouts)
    if (
      ![
        turnout.commonPortId,
        turnout.normalPortId,
        turnout.reversePortId,
      ].every(id => topology.ports.some(port => port.id === id))
    )
      issues.push(`${turnout.id} is missing a connected leg.`);
  return issues;
}

export default function PhysicalLayoutSetup() {
  const params = useParams<{ id: string }>();
  const [topology, setTopology] = useState(() => ({
    ...initialTopology,
    layoutId: Number(params.id) || 0,
  }));
  const [reviewed, setReviewed] = useState(false);
  const issues = useMemo(() => setupIssues(topology), [topology]);
  const routes = useMemo(
    () =>
      topology.signals.flatMap(signal =>
        topology.nodes
          .filter(
            node => node.kind === "boundary" || node.kind === "buffer_stop"
          )
          .flatMap(node => node.portIds)
          .filter(port => port !== signal.atPortId)
          .map(destination => ({
            entry: signal.name,
            destination,
            status: "Generated — review required",
          }))
      ),
    [topology]
  );
  const updateMode = (mode: LayoutMode) =>
    setTopology(current => ({
      ...current,
      mode,
      revision: current.revision + 1,
      powerDistricts: current.powerDistricts.map(d => ({
        ...d,
        tractionMode: mode === "hybrid" ? d.tractionMode : mode,
      })),
    }));
  const updatePower = (tractionMode: TractionMode) =>
    setTopology(current => ({
      ...current,
      revision: current.revision + 1,
      powerDistricts: current.powerDistricts.map(d => ({ ...d, tractionMode })),
    }));
  const updateTurnoutPolicy = (mode: "proved" | "assumed" | "manual") =>
    setTopology(current => ({
      ...current,
      revision: current.revision + 1,
      turnouts: current.turnouts.map(turnout => ({
        ...turnout,
        policy:
          mode === "proved"
            ? { mode, commandTimeoutMs: 1500 }
            : mode === "assumed"
              ? { mode, settlingTimeMs: 500, commandTimeoutMs: 1500 }
              : { mode, confirmationTimeoutMs: 30000 },
      })),
    }));

  return (
    <AppLayout>
      <div className="mx-auto max-w-6xl space-y-6 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="mb-2 flex items-center gap-2">
              <Badge variant="outline">Physical layout setup</Badge>
              <Badge variant="secondary">Revision {topology.revision}</Badge>
            </div>
            <h1 className="text-3xl font-bold">
              Prepare a small railway for simulation
            </h1>
            <p className="mt-2 max-w-3xl text-muted-foreground">
              Describe connected track, detection, signalling and power in one
              operational topology. This focused setup does not use the legacy
              railway-simulator editor.
            </p>
          </div>
          <Button disabled={issues.length > 0 || !reviewed}>
            <Play className="mr-2 h-4 w-4" />
            Prepare simulation
          </Button>
        </div>

        <div className="grid gap-4 md:grid-cols-4">
          {[
            {
              icon: TrainFront,
              label: "Track",
              value: `${topology.segments.length} segments`,
            },
            {
              icon: GitBranch,
              label: "Turnouts",
              value: `${topology.turnouts.length} configured`,
            },
            {
              icon: ShieldCheck,
              label: "Detection",
              value: `${topology.detectionSections.length} sections`,
            },
            { icon: Zap, label: "Power", value: topology.mode.toUpperCase() },
          ].map(item => (
            <Card key={item.label}>
              <CardContent className="flex items-center gap-3 p-4">
                <item.icon className="h-5 w-5 text-primary" />
                <div>
                  <p className="text-xs text-muted-foreground">{item.label}</p>
                  <p className="font-semibold">{item.value}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <Card>
            <CardHeader>
              <CardTitle>Connected railway</CardTitle>
              <CardDescription>
                The schematic is drawn directly from the operational nodes and
                track segments below.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <svg
                viewBox="0 0 620 260"
                className="h-72 w-full rounded-lg border bg-slate-950"
              >
                <line
                  x1="70"
                  y1="110"
                  x2="300"
                  y2="110"
                  stroke="#94a3b8"
                  strokeWidth="8"
                />
                <line
                  x1="300"
                  y1="110"
                  x2="550"
                  y2="110"
                  stroke="#94a3b8"
                  strokeWidth="8"
                />
                <line
                  x1="300"
                  y1="110"
                  x2="510"
                  y2="205"
                  stroke="#64748b"
                  strokeWidth="8"
                />
                <circle cx="300" cy="110" r="12" fill="#38bdf8" />
                <circle cx="115" cy="110" r="7" fill="#22c55e" />
                <rect
                  x="102"
                  y="68"
                  width="10"
                  height="26"
                  rx="2"
                  fill="#ef4444"
                />
                <g fill="#e2e8f0" fontSize="14">
                  <text x="35" y="145">
                    West entry
                  </text>
                  <text x="280" y="85">
                    T1
                  </text>
                  <text x="515" y="145">
                    Main exit
                  </text>
                  <text x="475" y="235">
                    Siding
                  </text>
                </g>
                {topology.detectionSections.map((section, index) => (
                  <text
                    key={section.id}
                    x={125 + index * 175}
                    y={index === 2 ? 190 : 132}
                    fill="#fbbf24"
                    fontSize="12"
                  >
                    {section.id}
                  </text>
                ))}
              </svg>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>1. Operating architecture</CardTitle>
              <CardDescription>
                DC, DCC and Hybrid remain common Headcode concepts.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="space-y-2">
                <Label>Layout control mode</Label>
                <Select
                  value={topology.mode}
                  onValueChange={value => updateMode(value as LayoutMode)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="dc">DC analogue</SelectItem>
                    <SelectItem value="dcc">DCC</SelectItem>
                    <SelectItem value="hybrid">Hybrid DC/DCC</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Power district P1</Label>
                <Select
                  value={topology.powerDistricts[0].tractionMode}
                  onValueChange={value => updatePower(value as TractionMode)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="dc">DC</SelectItem>
                    <SelectItem value="dcc">DCC</SelectItem>
                    <SelectItem value="switchable">Switchable</SelectItem>
                    <SelectItem value="isolated">Isolated</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <p className="text-sm text-muted-foreground">
                Power districts are electrical areas. They are deliberately
                separate from detection and signalling sections.
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>2. Turnout assurance</CardTitle>
              <CardDescription>
                Choose what Headcode may trust about T1.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Select
                value={topology.turnouts[0].policy.mode}
                onValueChange={value =>
                  updateTurnoutPolicy(value as "proved" | "assumed" | "manual")
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="proved">
                    Position feedback — proved
                  </SelectItem>
                  <SelectItem value="assumed">
                    No feedback — assumed after settling
                  </SelectItem>
                  <SelectItem value="manual">
                    Manual operator confirmation
                  </SelectItem>
                </SelectContent>
              </Select>
              <div className="rounded-md bg-muted p-3 text-sm">
                {topology.turnouts[0].policy.mode === "proved"
                  ? "A current matching observation is required before route locking."
                  : topology.turnouts[0].policy.mode === "assumed"
                    ? "Reduced assurance: successful command and settling time are accepted, but never shown as proved."
                    : "Confirmation expires after movement, restart, disconnect, contradiction or timeout."}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>3. Detection and signalling</CardTitle>
              <CardDescription>
                These remain separate even when they cover similar track.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {topology.detectionSections.map(section => (
                <div
                  key={section.id}
                  className="flex items-center justify-between rounded-md border p-3"
                >
                  <div>
                    <p className="font-medium">{section.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {section.segmentIds.join(", ")}
                    </p>
                  </div>
                  <Badge
                    variant={
                      section.monitoring === "detected"
                        ? "default"
                        : "destructive"
                    }
                  >
                    {section.monitoring}
                  </Badge>
                </div>
              ))}
              <p className="text-sm text-muted-foreground">
                {topology.signallingSections.length} logical signalling sections
                and {topology.signals.length} directed signal are configured.
              </p>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>4. Validate and review generated routes</CardTitle>
            <CardDescription>
              Headcode’s route compiler will validate these paths and derive
              turnout, protection and conflict requirements before operation.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {issues.length ? (
              <div className="space-y-2">
                {issues.map(issue => (
                  <div
                    key={issue}
                    className="flex gap-2 rounded-md border border-destructive/50 bg-destructive/10 p-3 text-sm"
                  >
                    <AlertTriangle className="h-4 w-4 shrink-0 text-destructive" />
                    {issue}
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex gap-2 rounded-md border border-emerald-500/50 bg-emerald-500/10 p-3 text-sm">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                The small proof topology has the required connected track,
                detection, signalling and compatible power configuration.
              </div>
            )}
            <div className="grid gap-2 md:grid-cols-2">
              {routes.map(route => (
                <div
                  key={`${route.entry}:${route.destination}`}
                  className="rounded-md border p-3"
                >
                  <p className="font-medium">
                    {route.entry} → {route.destination}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {route.status}
                  </p>
                </div>
              ))}
            </div>
            <Button
              variant={reviewed ? "secondary" : "default"}
              onClick={() => setReviewed(value => !value)}
              disabled={issues.length > 0}
            >
              {reviewed ? "Routes reviewed" : "Mark generated routes reviewed"}
            </Button>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
