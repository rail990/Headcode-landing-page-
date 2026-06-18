import { describe, expect, it, vi, beforeEach } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { createBetaSignup, getBetaSignupByEmail } from "./db";
import { notifyOwner } from "./_core/notification";
import { checkRateLimit, getClientIp, checkSubmissionTiming } from "./rateLimit";

// Mock the database module
vi.mock("./db", () => ({
  createBetaSignup: vi.fn().mockResolvedValue([{ insertId: 1 }]),
  getBetaSignupByEmail: vi.fn().mockResolvedValue(null),
  upsertUser: vi.fn(),
  getUserByOpenId: vi.fn(),
}));

// Mock the notification module
vi.mock("./_core/notification", () => ({
  notifyOwner: vi.fn().mockResolvedValue(true),
}));

// Mock the rate limiter so we can control it per test
vi.mock("./rateLimit", () => ({
  checkRateLimit: vi.fn().mockReturnValue({ allowed: true }),
  getClientIp: vi.fn().mockReturnValue("127.0.0.1"),
  checkSubmissionTiming: vi.fn().mockReturnValue(true),
  MIN_SUBMISSION_TIME_MS: 3000,
}));

const mockedCreateBetaSignup = vi.mocked(createBetaSignup);
const mockedGetBetaSignupByEmail = vi.mocked(getBetaSignupByEmail);
const mockedNotifyOwner = vi.mocked(notifyOwner);
const mockedCheckRateLimit = vi.mocked(checkRateLimit);
const mockedGetClientIp = vi.mocked(getClientIp);
const mockedCheckSubmissionTiming = vi.mocked(checkSubmissionTiming);

function createPublicContext(headers: Record<string, string> = {}): TrpcContext {
  return {
    user: null,
    req: {
      protocol: "https",
      headers,
      ip: "127.0.0.1",
      connection: { remoteAddress: "127.0.0.1" },
    } as TrpcContext["req"],
    res: {
      clearCookie: vi.fn(),
    } as unknown as TrpcContext["res"],
  };
}

const validInput = {
  name: "John Smith",
  email: "john@example.com",
  layoutType: "hybrid" as const,
  hardware: "Roco Z21, Raspberry Pi 4",
  experienceLevel: "intermediate" as const,
  _loadedAt: Date.now() - 10000, // 10 seconds ago
};

describe("beta.signup", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Reset mocks to default "allow" state
    mockedCheckRateLimit.mockReturnValue({ allowed: true });
    mockedGetBetaSignupByEmail.mockResolvedValue(null);
    mockedCheckSubmissionTiming.mockReturnValue(true);
    mockedGetClientIp.mockReturnValue("127.0.0.1");
    mockedCreateBetaSignup.mockResolvedValue([{ insertId: 1 }] as any);
    mockedNotifyOwner.mockResolvedValue(true);
  });

  // ─── Basic Functionality ──────────────────────────────────────────────

  it("accepts a valid beta signup and returns success", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.beta.signup(validInput);
    expect(result).toEqual({ success: true });
  });

  it("accepts signup without optional hardware field", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.beta.signup({
      name: "Jane Doe",
      email: "jane@example.com",
      layoutType: "dc",
      experienceLevel: "beginner",
      _loadedAt: Date.now() - 10000,
    });

    expect(result).toEqual({ success: true });
  });

  it("rejects signup with invalid email", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    await expect(
      caller.beta.signup({
        ...validInput,
        email: "not-an-email",
      })
    ).rejects.toThrow();
  });

  it("rejects signup with empty name", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    await expect(
      caller.beta.signup({
        ...validInput,
        name: "",
      })
    ).rejects.toThrow();
  });

  it("rejects signup with invalid layout type", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    await expect(
      caller.beta.signup({
        ...validInput,
        layoutType: "invalid" as any,
      })
    ).rejects.toThrow();
  });

  it("rejects signup with invalid experience level", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    await expect(
      caller.beta.signup({
        ...validInput,
        experienceLevel: "expert" as any,
      })
    ).rejects.toThrow();
  });

  it("calls createBetaSignup with correct data", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    await caller.beta.signup(validInput);

    expect(mockedCreateBetaSignup).toHaveBeenCalledWith({
      name: "John Smith",
      email: "john@example.com",
      layoutType: "hybrid",
      hardware: "Roco Z21, Raspberry Pi 4",
      experienceLevel: "intermediate",
    });
  });

  it("calls notifyOwner with signup details", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    await caller.beta.signup({
      ...validInput,
      name: "Bob",
      email: "bob@trains.co.uk",
    });

    expect(mockedNotifyOwner).toHaveBeenCalledWith({
      title: "New Beta Sign-up: Bob",
      content: expect.stringContaining("bob@trains.co.uk"),
    });
  });

  // ─── Honeypot Protection ──────────────────────────────────────────────

  it("silently discards signup when honeypot field is filled (bot)", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.beta.signup({
      ...validInput,
      website: "http://spam-bot.com", // honeypot filled = bot
    });

    // Returns success (to not tip off the bot) but doesn't save
    expect(result).toEqual({ success: true });
    expect(mockedCreateBetaSignup).not.toHaveBeenCalled();
  });

  it("allows signup when honeypot field is empty (human)", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.beta.signup({
      ...validInput,
      website: "", // empty = human
    });

    expect(result).toEqual({ success: true });
    expect(mockedCreateBetaSignup).toHaveBeenCalled();
  });

  it("allows signup when honeypot field is not provided", async () => {
    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.beta.signup(validInput);

    expect(result).toEqual({ success: true });
    expect(mockedCreateBetaSignup).toHaveBeenCalled();
  });

  // ─── Submission Timing Protection ─────────────────────────────────────

  it("rejects signup when form is submitted too quickly (bot)", async () => {
    mockedCheckSubmissionTiming.mockReturnValue(false); // too fast

    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    await expect(
      caller.beta.signup({
        ...validInput,
        _loadedAt: Date.now() - 500, // 0.5 seconds ago
      })
    ).rejects.toThrow("Please take your time");
  });

  it("allows signup when form is submitted at normal speed", async () => {
    mockedCheckSubmissionTiming.mockReturnValue(true); // normal speed

    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.beta.signup({
      ...validInput,
      _loadedAt: Date.now() - 10000, // 10 seconds ago
    });

    expect(result).toEqual({ success: true });
  });

  // ─── Rate Limiting ────────────────────────────────────────────────────

  it("rejects signup when rate limit is exceeded", async () => {
    mockedCheckRateLimit.mockReturnValue({ allowed: false, retryAfterMs: 3000000 }); // 50 minutes

    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    await expect(caller.beta.signup(validInput)).rejects.toThrow(
      "Too many sign-up attempts"
    );
  });

  it("allows signup when within rate limit", async () => {
    mockedCheckRateLimit.mockReturnValue({ allowed: true });

    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.beta.signup(validInput);
    expect(result).toEqual({ success: true });
  });

  // ─── Duplicate Email Prevention ───────────────────────────────────────

  it("rejects signup when email is already registered", async () => {
    mockedGetBetaSignupByEmail.mockResolvedValue({
      id: 1,
      name: "Existing User",
      email: "john@example.com",
      layoutType: "dc",
      hardware: null,
      experienceLevel: "beginner",
      createdAt: new Date(),
    });

    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    await expect(caller.beta.signup(validInput)).rejects.toThrow(
      "already been registered"
    );
  });

  it("allows signup when email is not yet registered", async () => {
    mockedGetBetaSignupByEmail.mockResolvedValue(null);

    const ctx = createPublicContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.beta.signup(validInput);
    expect(result).toEqual({ success: true });
  });

  // ─── IP Extraction ────────────────────────────────────────────────────

  it("extracts client IP and passes it to rate limiter", async () => {
    mockedGetClientIp.mockReturnValue("203.0.113.42");

    const ctx = createPublicContext({ "x-forwarded-for": "203.0.113.42" });
    const caller = appRouter.createCaller(ctx);

    await caller.beta.signup(validInput);

    expect(mockedGetClientIp).toHaveBeenCalled();
    expect(mockedCheckRateLimit).toHaveBeenCalledWith("203.0.113.42");
  });
});
