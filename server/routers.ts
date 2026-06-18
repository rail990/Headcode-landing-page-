import { COOKIE_NAME } from "@shared/const";
import { TRPCError } from "@trpc/server";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import {
  createBetaSignup, getBetaSignupByEmail,
  createLayout, getLayoutsByUserId, getLayoutById, updateLayout, deleteLayout,
  createTrack, getTracksByLayoutId, updateTrack, deleteTrack, deleteTracksByLayoutId,
  createBlock, getBlocksByLayoutId, getBlockById, updateBlock, deleteBlock,
  createSignal, getSignalsByLayoutId, updateSignal, deleteSignal,
  createPoint, getPointsByLayoutId, updatePoint, deletePoint,
  createRoute, getRouteById, getRoutesByLayoutId, updateRoute, deleteRoute,
  createLoco, getLocosByLayoutId, updateLoco, deleteLoco,
} from "./db";
import { notifyOwner } from "./_core/notification";
import { checkRateLimit, getClientIp, checkSubmissionTiming } from "./rateLimit";
import { z } from "zod";

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),

  // ─── Beta Sign-up ─────────────────────────────────────────────────────────
  beta: router({
    signup: publicProcedure
      .input(z.object({
        name: z.string().min(1, "Name is required"),
        email: z.string().email("Valid email is required"),
        layoutType: z.enum(["dc", "dcc", "hybrid"]),
        hardware: z.string().optional(),
        experienceLevel: z.enum(["beginner", "intermediate", "advanced"]),
        website: z.string().optional(),
        _loadedAt: z.number().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        if (input.website && input.website.length > 0) {
          return { success: true };
        }
        if (input._loadedAt) {
          const isHumanTiming = checkSubmissionTiming(input._loadedAt);
          if (!isHumanTiming) {
            throw new TRPCError({ code: "TOO_MANY_REQUESTS", message: "Please take your time filling out the form and try again." });
          }
        }
        const clientIp = getClientIp(ctx.req);
        const rateCheck = checkRateLimit(clientIp);
        if (!rateCheck.allowed) {
          const minutesLeft = Math.ceil((rateCheck.retryAfterMs || 0) / 60000);
          throw new TRPCError({ code: "TOO_MANY_REQUESTS", message: `Too many sign-up attempts. Please try again in ${minutesLeft} minutes.` });
        }
        const existingSignup = await getBetaSignupByEmail(input.email);
        if (existingSignup) {
          throw new TRPCError({ code: "CONFLICT", message: "This email address has already been registered for the beta. We'll be in touch!" });
        }
        try {
          await createBetaSignup({
            name: input.name, email: input.email, layoutType: input.layoutType,
            hardware: input.hardware ?? null, experienceLevel: input.experienceLevel,
          });
        } catch (dbError: any) {
          if (dbError?.code === "ER_DUP_ENTRY" || dbError?.message?.includes("Duplicate entry")) {
            throw new TRPCError({ code: "CONFLICT", message: "This email address has already been registered for the beta. We'll be in touch!" });
          }
          throw dbError;
        }
        await notifyOwner({
          title: "New Beta Sign-up: " + input.name,
          content: `Name: ${input.name}\nEmail: ${input.email}\nLayout Type: ${input.layoutType}\nHardware: ${input.hardware || "Not specified"}\nExperience: ${input.experienceLevel}`,
        });
        return { success: true };
      }),
  }),

  // ─── Layouts ──────────────────────────────────────────────────────────────
  layouts: router({
    list: protectedProcedure.query(async ({ ctx }) => {
      return getLayoutsByUserId(ctx.user.id);
    }),

    get: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input, ctx }) => {
        const layout = await getLayoutById(input.id, ctx.user.id);
        if (!layout) throw new TRPCError({ code: "NOT_FOUND", message: "Layout not found" });
        return layout;
      }),

    create: protectedProcedure
      .input(z.object({
        name: z.string().min(1).max(255),
        description: z.string().optional(),
        mode: z.enum(["dc", "dcc", "hybrid"]),
        gauge: z.string().max(20).optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        await createLayout({ ...input, userId: ctx.user.id, description: input.description ?? null, gauge: input.gauge ?? "N" });
        return { success: true };
      }),

    update: protectedProcedure
      .input(z.object({
        id: z.number(),
        name: z.string().min(1).max(255).optional(),
        description: z.string().optional(),
        mode: z.enum(["dc", "dcc", "hybrid"]).optional(),
        gauge: z.string().max(20).optional(),
        canvasState: z.any().optional(),
      }))
      .mutation(async ({ input, ctx }) => {
        const { id, ...data } = input;
        await updateLayout(id, ctx.user.id, data);
        return { success: true };
      }),

    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input, ctx }) => {
        await deleteLayout(input.id, ctx.user.id);
        return { success: true };
      }),
  }),

  // ─── Tracks ───────────────────────────────────────────────────────────────
  tracks: router({
    list: protectedProcedure
      .input(z.object({ layoutId: z.number() }))
      .query(async ({ input }) => {
        return getTracksByLayoutId(input.layoutId);
      }),

    create: protectedProcedure
      .input(z.object({
        layoutId: z.number(),
        type: z.enum(["straight", "curve", "point_left", "point_right", "crossover", "buffer"]),
        x: z.number(),
        y: z.number(),
        rotation: z.number().optional(),
        blockId: z.number().nullable().optional(),
        connections: z.any().optional(),
      }))
      .mutation(async ({ input }) => {
        await createTrack({ ...input, rotation: input.rotation ?? 0, blockId: input.blockId ?? null, connections: input.connections ?? null });
        return { success: true };
      }),

    update: protectedProcedure
      .input(z.object({
        id: z.number(),
        x: z.number().optional(),
        y: z.number().optional(),
        rotation: z.number().optional(),
        blockId: z.number().nullable().optional(),
        connections: z.any().optional(),
      }))
      .mutation(async ({ input }) => {
        const { id, ...data } = input;
        await updateTrack(id, data);
        return { success: true };
      }),

    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await deleteTrack(input.id);
        return { success: true };
      }),

    deleteAll: protectedProcedure
      .input(z.object({ layoutId: z.number() }))
      .mutation(async ({ input }) => {
        await deleteTracksByLayoutId(input.layoutId);
        return { success: true };
      }),
  }),

  // ─── Blocks ───────────────────────────────────────────────────────────────
  blocks: router({
    list: protectedProcedure
      .input(z.object({ layoutId: z.number() }))
      .query(async ({ input }) => {
        return getBlocksByLayoutId(input.layoutId);
      }),

    get: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        const block = await getBlockById(input.id);
        if (!block) throw new TRPCError({ code: "NOT_FOUND", message: "Block not found" });
        return block;
      }),

    create: protectedProcedure
      .input(z.object({
        layoutId: z.number(),
        name: z.string().min(1).max(100),
        detectionMethod: z.enum(["current_sensing", "ir_sensor", "reed_switch", "manual", "none"]).optional(),
        speedLimit: z.number().min(0).optional(),
        brakingDistance: z.number().min(0).optional(),
        allowShuntOverride: z.boolean().optional(),
        labelX: z.number().optional(),
        labelY: z.number().optional(),
        color: z.string().max(7).optional(),
      }))
      .mutation(async ({ input }) => {
        await createBlock(input);
        return { success: true };
      }),

    update: protectedProcedure
      .input(z.object({
        id: z.number(),
        name: z.string().min(1).max(100).optional(),
        detectionMethod: z.enum(["current_sensing", "ir_sensor", "reed_switch", "manual", "none"]).optional(),
        state: z.enum(["clear", "occupied", "reserved", "fault"]).optional(),
        speedLimit: z.number().min(0).optional(),
        brakingDistance: z.number().min(0).optional(),
        allowShuntOverride: z.boolean().optional(),
        labelX: z.number().optional(),
        labelY: z.number().optional(),
        color: z.string().max(7).optional(),
      }))
      .mutation(async ({ input }) => {
        const { id, ...data } = input;
        await updateBlock(id, data);
        return { success: true };
      }),

    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await deleteBlock(input.id);
        return { success: true };
      }),
  }),

  // ─── Signals ──────────────────────────────────────────────────────────────
  signals: router({
    list: protectedProcedure
      .input(z.object({ layoutId: z.number() }))
      .query(async ({ input }) => {
        return getSignalsByLayoutId(input.layoutId);
      }),

    create: protectedProcedure
      .input(z.object({
        layoutId: z.number(),
        name: z.string().min(1).max(100),
        type: z.enum(["2_aspect", "3_aspect", "4_aspect", "shunt"]),
        protectsBlockId: z.number().nullable().optional(),
        x: z.number(),
        y: z.number(),
        rotation: z.number().optional(),
        autoClear: z.boolean().optional(),
        dccAddress: z.number().nullable().optional(),
      }))
      .mutation(async ({ input }) => {
        await createSignal({ ...input, rotation: input.rotation ?? 0, protectsBlockId: input.protectsBlockId ?? null, dccAddress: input.dccAddress ?? null });
        return { success: true };
      }),

    update: protectedProcedure
      .input(z.object({
        id: z.number(),
        name: z.string().min(1).max(100).optional(),
        type: z.enum(["2_aspect", "3_aspect", "4_aspect", "shunt"]).optional(),
        protectsBlockId: z.number().nullable().optional(),
        aspect: z.enum(["red", "yellow", "double_yellow", "green"]).optional(),
        x: z.number().optional(),
        y: z.number().optional(),
        rotation: z.number().optional(),
        autoClear: z.boolean().optional(),
        dccAddress: z.number().nullable().optional(),
      }))
      .mutation(async ({ input }) => {
        const { id, ...data } = input;
        await updateSignal(id, data);
        return { success: true };
      }),

    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await deleteSignal(input.id);
        return { success: true };
      }),
  }),

  // ─── Points ───────────────────────────────────────────────────────────────
  points: router({
    list: protectedProcedure
      .input(z.object({ layoutId: z.number() }))
      .query(async ({ input }) => {
        return getPointsByLayoutId(input.layoutId);
      }),

    create: protectedProcedure
      .input(z.object({
        layoutId: z.number(),
        name: z.string().min(1).max(100),
        x: z.number(),
        y: z.number(),
        rotation: z.number().optional(),
        dccAddress: z.number().nullable().optional(),
        gpioPin: z.number().nullable().optional(),
      }))
      .mutation(async ({ input }) => {
        await createPoint({ ...input, rotation: input.rotation ?? 0, dccAddress: input.dccAddress ?? null, gpioPin: input.gpioPin ?? null });
        return { success: true };
      }),

    update: protectedProcedure
      .input(z.object({
        id: z.number(),
        name: z.string().min(1).max(100).optional(),
        position: z.enum(["normal", "reverse"]).optional(),
        x: z.number().optional(),
        y: z.number().optional(),
        rotation: z.number().optional(),
        dccAddress: z.number().nullable().optional(),
        gpioPin: z.number().nullable().optional(),
        locked: z.boolean().optional(),
      }))
      .mutation(async ({ input }) => {
        const { id, ...data } = input;
        await updatePoint(id, data);
        return { success: true };
      }),

    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await deletePoint(input.id);
        return { success: true };
      }),
  }),

  // ─── Routes ───────────────────────────────────────────────────────────────
  routes: router({
    list: protectedProcedure
      .input(z.object({ layoutId: z.number() }))
      .query(async ({ input }) => {
        return getRoutesByLayoutId(input.layoutId);
      }),

    create: protectedProcedure
      .input(z.object({
        layoutId: z.number(),
        name: z.string().min(1).max(100),
        description: z.string().optional(),
        pointSequence: z.any().optional(),
        signalSequence: z.any().optional(),
        reservedBlocks: z.any().optional(),
        color: z.string().max(7).optional(),
      }))
      .mutation(async ({ input }) => {
        await createRoute({ ...input, description: input.description ?? null, pointSequence: input.pointSequence ?? null, signalSequence: input.signalSequence ?? null, reservedBlocks: input.reservedBlocks ?? null });
        return { success: true };
      }),

    update: protectedProcedure
      .input(z.object({
        id: z.number(),
        name: z.string().min(1).max(100).optional(),
        description: z.string().optional(),
        state: z.enum(["unset", "setting", "set", "locked"]).optional(),
        pointSequence: z.any().optional(),
        signalSequence: z.any().optional(),
        reservedBlocks: z.any().optional(),
        color: z.string().max(7).optional(),
      }))
      .mutation(async ({ input }) => {
        const { id, ...data } = input;
        await updateRoute(id, data);
        return { success: true };
      }),

    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await deleteRoute(input.id);
        return { success: true };
      }),

    // Set a route (change all points and signals, reserve blocks)
    setRoute: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        // Get the route to find its reserved blocks
        const route = await getRouteById(input.id);
        if (!route) throw new TRPCError({ code: "NOT_FOUND", message: "Route not found" });

        // Reserve blocks associated with this route
        if (route.reservedBlocks && Array.isArray(route.reservedBlocks)) {
          for (const blockId of route.reservedBlocks as number[]) {
            const block = await getBlockById(blockId);
            if (block && block.state === "occupied") {
              throw new TRPCError({ code: "CONFLICT", message: `Block ${block.name} is occupied — cannot set route` });
            }
            if (block && block.state === "reserved") {
              throw new TRPCError({ code: "CONFLICT", message: `Block ${block.name} is already reserved by another route` });
            }
            await updateBlock(blockId, { state: "reserved" });
          }
        }

        // Update route state
        await updateRoute(input.id, { state: "set" });
        // TODO: When hardware is connected, send point/signal commands to Pi
        return { success: true };
      }),

    // Unset a route (release blocks, return signals to red)
    unsetRoute: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        const route = await getRouteById(input.id);
        if (!route) throw new TRPCError({ code: "NOT_FOUND", message: "Route not found" });

        // Release reserved blocks
        if (route.reservedBlocks && Array.isArray(route.reservedBlocks)) {
          for (const blockId of route.reservedBlocks as number[]) {
            await updateBlock(blockId, { state: "clear" });
          }
        }

        await updateRoute(input.id, { state: "unset" });
        return { success: true };
      }),
  }),

  // ─── Locos ────────────────────────────────────────────────────────────────
  locos: router({
    list: protectedProcedure
      .input(z.object({ layoutId: z.number() }))
      .query(async ({ input }) => {
        return getLocosByLayoutId(input.layoutId);
      }),

    create: protectedProcedure
      .input(z.object({
        layoutId: z.number(),
        name: z.string().min(1).max(100),
        dccAddress: z.number().nullable().optional(),
        dcBlockId: z.number().nullable().optional(),
        mode: z.enum(["dcc", "dc"]),
        maxSpeed: z.number().min(1).max(128).optional(),
        manufacturer: z.string().max(100).optional(),
        model: z.string().max(100).optional(),
        imageUrl: z.string().optional(),
        functions: z.any().optional(),
        notes: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        await createLoco({
          ...input,
          dccAddress: input.dccAddress ?? null,
          dcBlockId: input.dcBlockId ?? null,
          maxSpeed: input.maxSpeed ?? 128,
          manufacturer: input.manufacturer ?? null,
          model: input.model ?? null,
          imageUrl: input.imageUrl ?? null,
          functions: input.functions ?? null,
          notes: input.notes ?? null,
        });
        return { success: true };
      }),

    update: protectedProcedure
      .input(z.object({
        id: z.number(),
        name: z.string().min(1).max(100).optional(),
        dccAddress: z.number().nullable().optional(),
        dcBlockId: z.number().nullable().optional(),
        mode: z.enum(["dcc", "dc"]).optional(),
        maxSpeed: z.number().min(1).max(128).optional(),
        currentSpeed: z.number().min(0).max(128).optional(),
        direction: z.enum(["forward", "reverse"]).optional(),
        currentBlockId: z.number().nullable().optional(),
        manufacturer: z.string().max(100).optional(),
        model: z.string().max(100).optional(),
        imageUrl: z.string().optional(),
        functions: z.any().optional(),
        notes: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        const { id, ...data } = input;
        await updateLoco(id, data);
        return { success: true };
      }),

    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await deleteLoco(input.id);
        return { success: true };
      }),

    // Set speed (for control panel)
    setSpeed: protectedProcedure
      .input(z.object({
        id: z.number(),
        speed: z.number().min(0).max(128),
        direction: z.enum(["forward", "reverse"]).optional(),
      }))
      .mutation(async ({ input }) => {
        // TODO: When hardware is connected, send DCC/DC speed command to Pi
        const data: any = { currentSpeed: input.speed };
        if (input.direction) data.direction = input.direction;
        await updateLoco(input.id, data);
        return { success: true };
      }),

    // Emergency stop (all locos on a layout)
    emergencyStop: protectedProcedure
      .input(z.object({ layoutId: z.number() }))
      .mutation(async ({ input }) => {
        // TODO: When hardware is connected, send emergency stop to Pi
        const allLocos = await getLocosByLayoutId(input.layoutId);
        for (const loco of allLocos) {
          await updateLoco(loco.id, { currentSpeed: 0 });
        }
        return { success: true };
      }),
  }),
});

export type AppRouter = typeof appRouter;
