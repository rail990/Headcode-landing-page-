import { useState, useEffect } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import {
  Shield,
  Signal,
  Route,
  Zap,
  ChevronRight,
  Cpu,
  Check,
  ExternalLink,
  ArrowRight,
} from "lucide-react";
import { motion } from "framer-motion";

// ─── Navigation ───────────────────────────────────────────────────────────────

function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
      scrolled
        ? "bg-white/90 backdrop-blur-xl shadow-sm border-b border-gray-200/60"
        : "bg-transparent"
    }`}>
      <div className="container flex h-16 items-center justify-between">
        <a href="#" className={`text-xl font-bold tracking-tight transition-colors ${
          scrolled ? "text-gray-900" : "text-white"
        }`}>
          HEADCODE
        </a>
        <div className="hidden md:flex items-center gap-8">
          {["Features", "Modes", "Pricing", "Hardware"].map((item) => (
            <a
              key={item}
              href={`#${item.toLowerCase()}`}
              className={`text-sm font-medium transition-colors ${
                scrolled
                  ? "text-gray-600 hover:text-gray-900"
                  : "text-white/70 hover:text-white"
              }`}
            >
              {item}
            </a>
          ))}
          <a
            href="#beta"
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition-all hover:bg-emerald-700 hover:shadow-lg hover:shadow-emerald-600/20"
          >
            Join Beta
          </a>
        </div>
        <button
          className={`md:hidden ${scrolled ? "text-gray-900" : "text-white"}`}
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label="Toggle menu"
        >
          <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            {mobileOpen ? (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            ) : (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            )}
          </svg>
        </button>
      </div>
      {mobileOpen && (
        <div className="md:hidden bg-white/95 backdrop-blur-xl border-t border-gray-200/60 px-4 py-4 space-y-3 shadow-lg">
          {["Features", "Modes", "Pricing", "Hardware"].map((item) => (
            <a
              key={item}
              href={`#${item.toLowerCase()}`}
              onClick={() => setMobileOpen(false)}
              className="block text-sm font-medium text-gray-700 hover:text-gray-900"
            >
              {item}
            </a>
          ))}
          <a href="#beta" onClick={() => setMobileOpen(false)} className="block rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white text-center">
            Join Beta
          </a>
        </div>
      )}
    </nav>
  );
}

// ─── Hero Section (Dark) ─────────────────────────────────────────────────────

function HeroSection() {
  return (
    <section className="dark-zone relative min-h-screen flex items-center justify-center overflow-hidden pt-16">
      {/* Background effects */}
      <div className="absolute inset-0 bg-gradient-to-b from-emerald-950/30 via-transparent to-transparent" />
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-[900px] h-[900px] rounded-full bg-emerald-500/5 blur-[150px]" />
      <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-emerald-950/20 to-transparent" />

      <div className="container relative z-10 py-24 lg:py-32">
        <div className="max-w-4xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-4 py-1.5 mb-8"
          >
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-xs font-medium text-emerald-300 uppercase tracking-wider">
              Beta now open — Free access
            </span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="text-5xl sm:text-6xl lg:text-7xl font-bold tracking-tight leading-[1.08] mb-6 text-white"
          >
            Every layout.{" "}
            <span className="bg-gradient-to-r from-emerald-400 to-emerald-300 bg-clip-text text-transparent">
              Fully
            </span>{" "}
            in control.
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="text-lg sm:text-xl text-gray-400 max-w-2xl mx-auto mb-10 leading-relaxed"
          >
            Automatic signals, crash blocking, and route setting — for DC analogue
            and DCC digital layouts. One app, every gauge, any system.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="flex flex-col sm:flex-row gap-4 justify-center"
          >
            <a
              href="#beta"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-500 px-8 py-3.5 text-base font-semibold text-white transition-all hover:bg-emerald-400 hover:shadow-xl hover:shadow-emerald-500/25 hover:-translate-y-0.5"
            >
              Join the free beta
              <ChevronRight className="h-4 w-4" />
            </a>
            <a
              href="#modes"
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/15 px-8 py-3.5 text-base font-medium text-white/90 transition-all hover:bg-white/5 hover:border-white/25"
            >
              See which mode suits you
            </a>
          </motion.div>
        </div>

        {/* Animated Layout Diagram */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.5 }}
          className="mt-16 lg:mt-24 max-w-3xl mx-auto"
        >
          <LayoutDiagram />
        </motion.div>
      </div>
    </section>
  );
}

// ─── Animated Layout Diagram ──────────────────────────────────────────────────

function LayoutDiagram() {
  return (
    <div className="relative rounded-2xl border border-white/10 bg-white/5 p-6 sm:p-8 backdrop-blur-sm shadow-2xl shadow-black/20">
      <p className="text-xs font-medium uppercase tracking-widest text-gray-500 mb-6">
        Live layout view — signals update in real time
      </p>
      <div className="relative h-32 sm:h-40">
        {/* Track line */}
        <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-white/15 -translate-y-1/2 rounded-full" />

        {/* Block sections */}
        {["Block A", "Block B", "Block C", "DC District"].map((label, i) => (
          <div
            key={label}
            className="absolute top-1/2 -translate-y-1/2"
            style={{ left: `${i * 25}%`, width: "25%" }}
          >
            <div className="relative mx-2">
              <div className="h-1.5 bg-white/8 rounded-full" />
              <p className="text-[10px] sm:text-xs text-gray-500 mt-3 text-center font-medium uppercase tracking-wide">
                {label}
              </p>
            </div>
          </div>
        ))}

        {/* Animated train */}
        <motion.div
          className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2"
          animate={{ left: ["5%", "90%"] }}
          transition={{ duration: 8, repeat: Infinity, repeatType: "reverse", ease: "easeInOut" }}
        >
          <div className="flex items-center gap-0.5">
            <div className="w-8 h-4 sm:w-10 sm:h-5 rounded-sm bg-emerald-400 shadow-lg shadow-emerald-400/40" />
            <div className="w-5 h-3 sm:w-6 sm:h-4 rounded-sm bg-emerald-400/60" />
          </div>
        </motion.div>

        {/* Signal indicators */}
        {[0, 1, 2].map((i) => (
          <motion.div
            key={i}
            className="absolute -top-2"
            style={{ left: `${(i + 1) * 25}%` }}
            animate={{ opacity: [1, 0.3, 1] }}
            transition={{ duration: 2, repeat: Infinity, delay: i * 0.7 }}
          >
            <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-emerald-400 shadow-md shadow-emerald-400/50" />
          </motion.div>
        ))}
      </div>

      {/* Mode badge */}
      <div className="absolute top-4 right-4 sm:top-6 sm:right-8">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 text-[10px] sm:text-xs font-medium text-emerald-400">
          DCC + DC Live
        </span>
      </div>
    </div>
  );
}

// ─── Stats Bar (Dark) ────────────────────────────────────────────────────────

function StatsBar() {
  const stats = [
    { value: "DC+DCC", label: "Both systems supported natively" },
    { value: "<50ms", label: "Local crash blocking response" },
    { value: "£5", label: "Entry price — no DCC needed" },
    { value: "Free", label: "During beta — no card required" },
  ];

  return (
    <section className="dark-zone border-t border-white/5">
      <div className="container py-14 sm:py-16">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-12">
          {stats.map((stat) => (
            <div key={stat.value} className="text-center">
              <p className="text-2xl sm:text-3xl font-bold text-emerald-400 mb-1">{stat.value}</p>
              <p className="text-xs sm:text-sm text-gray-500">{stat.label}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── Dark to Light Transition ────────────────────────────────────────────────

function DarkToLightTransition() {
  return <div className="gradient-transition h-24 sm:h-32" />;
}

// ─── Features Section (Light) ────────────────────────────────────────────────

function FeaturesSection() {
  const features = [
    {
      icon: Shield,
      title: "Crash Blocking",
      badge: "DC + DCC",
      description: "Trains detect each other automatically. Block occupancy sensors feed live data to the app. DC districts are cut instantly; DCC locos receive an emergency stop command.",
    },
    {
      icon: Signal,
      title: "Real Signal Logic",
      badge: "DC + DCC",
      description: "Signals that behave like the real thing. Red, yellow, green — updated instantly as trains move through blocks on either system. No scripting. No manual triggers.",
    },
    {
      icon: Route,
      title: "Route Setting & Points",
      badge: "DCC",
      description: "Set a route and the app throws the right points, checks every block is clear, and locks the path until your train is through. Just like a real signalbox.",
    },
    {
      icon: Zap,
      title: "Hybrid DC/DCC",
      badge: "Unique",
      description: "Run DC and DCC on the same layout simultaneously. Mixed fleets, cross-system crash blocking, and staged migration tools to upgrade at your own pace.",
    },
  ];

  return (
    <section id="features" className="py-24 lg:py-32 scroll-mt-20 bg-background">
      <div className="container">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <p className="text-sm font-semibold uppercase tracking-widest text-emerald-600 mb-3">Core Features</p>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-gray-900 mb-4">
            Everything your layout needs.
          </h2>
          <p className="text-gray-500 text-lg">
            Modern software for modern and traditional layouts alike.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 gap-6 lg:gap-8">
          {features.map((feature, i) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.1 }}
              className="group relative rounded-2xl border border-gray-200 bg-white p-6 sm:p-8 transition-all hover:border-emerald-200 hover:shadow-lg hover:shadow-emerald-50"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 group-hover:bg-emerald-100 transition-colors">
                  <feature.icon className="h-5 w-5" />
                </div>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-gray-400 bg-gray-100 px-2.5 py-1 rounded-full">
                  {feature.badge}
                </span>
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">{feature.title}</h3>
              <p className="text-sm text-gray-500 leading-relaxed">{feature.description}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── Mode Tabs Section (Light) ───────────────────────────────────────────────

function ModeTabsSection() {
  const [activeTab, setActiveTab] = useState<"dc" | "dcc" | "hybrid">("dc");

  const modes = {
    dc: {
      title: "DC Analogue",
      description: "Perfect for traditional layouts running on standard analogue DC power. No DCC system needed — just a Raspberry Pi and an L298N motor driver per district.",
      features: [
        "Block occupancy detection — same sensors as DCC",
        "Automatic crash blocking — cuts power to the approach district instantly",
        "Signal logic — red, yellow, green based on block state",
        "Speed control per district — variable voltage via PWM",
        "Clear upgrade path — add a DCC system later and switch modes",
      ],
    },
    dcc: {
      title: "DCC Digital",
      description: "Full DCC control via the Roco Z21 or DCC-EX command station. Address individual locos, throw points, and run complex routes — all from the Headcode app.",
      features: [
        "Loco control — speed, direction, functions",
        "Block occupancy detection via sensors",
        "Automatic crash blocking — emergency stop commands",
        "Full signal logic with aspect changes",
        "Route setting with point interlocking",
      ],
    },
    hybrid: {
      title: "Hybrid DC + DCC",
      description: "The best of both worlds. Run DC analogue and DCC digital on the same layout simultaneously, with cross-system crash blocking and seamless integration.",
      features: [
        "DC + DCC combined on one layout",
        "Cross-system crash blocking between DC and DCC sections",
        "Unlimited districts and blocks",
        "Full route setting across both systems",
        "Staged migration tools — upgrade at your own pace",
      ],
    },
  };

  const currentMode = modes[activeTab];

  return (
    <section id="modes" className="py-24 lg:py-32 bg-gray-50 scroll-mt-20">
      <div className="container">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <p className="text-sm font-semibold uppercase tracking-widest text-emerald-600 mb-3">Choose Your Mode</p>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-gray-900 mb-4">
            Which mode is right for you?
          </h2>
          <p className="text-gray-500 text-lg">
            Pick the tab that matches your layout — or see how hybrid works if you run both.
          </p>
        </div>

        {/* Tab buttons */}
        <div className="flex justify-center mb-10">
          <div className="inline-flex rounded-xl bg-white border border-gray-200 p-1.5 shadow-sm">
            {(["dc", "dcc", "hybrid"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-6 py-2.5 rounded-lg text-sm font-medium transition-all ${
                  activeTab === tab
                    ? "bg-emerald-600 text-white shadow-sm"
                    : "text-gray-500 hover:text-gray-900"
                }`}
              >
                {tab === "dc" ? "DC Analogue" : tab === "dcc" ? "DCC Digital" : "Hybrid"}
              </button>
            ))}
          </div>
        </div>

        {/* Tab content */}
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="max-w-3xl mx-auto rounded-2xl border border-gray-200 bg-white p-8 sm:p-10 shadow-sm"
        >
          <h3 className="text-2xl font-bold text-gray-900 mb-3">{currentMode.title}</h3>
          <p className="text-gray-500 mb-6 leading-relaxed">{currentMode.description}</p>
          <ul className="space-y-3">
            {currentMode.features.map((feature) => (
              <li key={feature} className="flex items-start gap-3">
                <div className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-100 mt-0.5 shrink-0">
                  <Check className="h-3 w-3 text-emerald-600" />
                </div>
                <span className="text-sm text-gray-700">{feature}</span>
              </li>
            ))}
          </ul>
        </motion.div>
      </div>
    </section>
  );
}

// ─── Pricing Section (Light) ─────────────────────────────────────────────────

function PricingSection() {
  const tiers = [
    {
      name: "Starter",
      price: "£5",
      period: "/mo",
      description: "DC analogue layouts. Crash blocking and signals without needing DCC.",
      features: ["Up to 2 DC districts", "Block occupancy detection", "Crash blocking", "Signal logic", "PWM speed control"],
      badge: "DC only",
      highlighted: false,
    },
    {
      name: "DCC Hobbyist",
      price: "£12",
      period: "/mo",
      description: "DCC layouts up to 8 blocks. Great for home layouts and oval running.",
      features: ["Z21 loco control", "Up to 8 blocks", "Crash blocking", "Signal logic", "Basic point control"],
      badge: "DCC",
      highlighted: false,
    },
    {
      name: "DCC Enthusiast",
      price: "£22",
      period: "/mo",
      description: "Unlimited blocks, full route setting and automation. For serious layouts.",
      features: ["Unlimited blocks", "Full route setting", "Point interlocking", "Automation rules", "Priority support"],
      badge: "Most popular",
      highlighted: true,
    },
    {
      name: "Hybrid",
      price: "£28",
      period: "/mo",
      description: "DC and DCC on the same layout. Mixed fleets, cross-system crash blocking.",
      features: ["DC + DCC combined", "Cross-system blocking", "Unlimited districts", "Full route setting", "Staged migration tools"],
      badge: "DC + DCC",
      highlighted: false,
    },
    {
      name: "Club",
      price: "£55",
      period: "/mo",
      description: "Multi-user access, shared layout management. For clubs and exhibition layouts.",
      features: ["Up to 10 users", "Shared layout config", "API access", "Usage analytics", "Priority support"],
      badge: "Clubs",
      highlighted: false,
    },
  ];

  return (
    <section id="pricing" className="py-24 lg:py-32 scroll-mt-20 bg-background">
      <div className="container">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <p className="text-sm font-semibold uppercase tracking-widest text-emerald-600 mb-3">Pricing</p>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-gray-900 mb-4">
            Simple, honest pricing.
          </h2>
          <p className="text-gray-500 text-lg">
            Start free during beta. Pick the tier that matches your layout.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-5">
          {tiers.map((tier, i) => (
            <motion.div
              key={tier.name}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: i * 0.08 }}
              className={`relative rounded-2xl border p-6 flex flex-col transition-all hover:-translate-y-1 hover:shadow-lg ${
                tier.highlighted
                  ? "border-emerald-300 bg-emerald-50 shadow-md shadow-emerald-100"
                  : "border-gray-200 bg-white hover:border-emerald-200 hover:shadow-emerald-50"
              }`}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-semibold text-gray-900">{tier.name}</h3>
                <span className={`text-[10px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                  tier.highlighted ? "bg-emerald-200 text-emerald-800" : "bg-gray-100 text-gray-500"
                }`}>
                  {tier.badge}
                </span>
              </div>
              <div className="mb-3">
                <span className="text-3xl font-bold text-gray-900">{tier.price}</span>
                <span className="text-sm text-gray-400">{tier.period}</span>
              </div>
              <p className="text-xs text-gray-500 mb-5 leading-relaxed">{tier.description}</p>
              <ul className="space-y-2.5 flex-1">
                {tier.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2">
                    <Check className="h-3.5 w-3.5 text-emerald-600 mt-0.5 shrink-0" />
                    <span className="text-xs text-gray-600">{feature}</span>
                  </li>
                ))}
              </ul>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── Hardware Section (Light) ────────────────────────────────────────────────

function HardwareSection() {
  const hardware = [
    {
      name: "Roco Z21",
      description: "DCC command station with LAN connectivity. The backbone of your DCC layout.",
      price: "~£350",
      link: "https://www.gaugemaster.com/roco-10820-z21-digital-centre",
    },
    {
      name: "Raspberry Pi 4",
      description: "Runs Headcode locally. Handles DC PWM output and connects to your network.",
      price: "~£90",
      link: "https://thepihut.com/products/raspberry-pi-4-model-b",
    },
    {
      name: "TCRT5000 IR Sensors",
      description: "Non-invasive train detection. Mounts between sleepers — no track cuts needed.",
      price: "~£7 (10-pack)",
      link: "https://www.amazon.co.uk/TCRT5000-Infrared-Reflective-Photoelectric-Avoidance/dp/B08QVQVGLK",
    },
    {
      name: "L298N Motor Driver",
      description: "Dual H-bridge for DC district speed control via Raspberry Pi PWM signals.",
      price: "~£3",
      link: "https://kunkune.co.uk/shop/servo-motors-and-shields/l298n-dual-h-bridge-stepper-motor-driver-board/",
    },
    {
      name: "DCC-EX Command Station",
      description: "Open-source Arduino-based DCC command station. Affordable alternative to the Z21.",
      price: "~£45",
      link: "https://www.amazon.co.uk/dp/B008GRTSV6",
    },
  ];

  return (
    <section id="hardware" className="py-24 lg:py-32 bg-gray-50 scroll-mt-20">
      <div className="container">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <p className="text-sm font-semibold uppercase tracking-widest text-emerald-600 mb-3">Get Started</p>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-gray-900 mb-4">
            Compatible hardware
          </h2>
          <p className="text-gray-500 text-lg">
            Everything you need to get started. Click any card to find a retailer.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-5">
          {hardware.map((item, i) => (
            <motion.a
              key={item.name}
              href={item.link}
              target="_blank"
              rel="noopener noreferrer"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: i * 0.08 }}
              className="group relative rounded-2xl border border-gray-200 bg-white p-6 transition-all hover:border-emerald-200 hover:shadow-lg hover:shadow-emerald-50 hover:-translate-y-1"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 group-hover:bg-emerald-100 transition-colors">
                  <Cpu className="h-4 w-4" />
                </div>
                <ExternalLink className="h-3.5 w-3.5 text-gray-300 group-hover:text-emerald-500 transition-colors" />
              </div>
              <h3 className="text-sm font-semibold text-gray-900 mb-1">{item.name}</h3>
              <p className="text-xs text-gray-500 leading-relaxed mb-3">{item.description}</p>
              <p className="text-sm font-semibold text-emerald-600">{item.price}</p>
            </motion.a>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── Beta Sign-up Form (Light with accent) ───────────────────────────────────

function BetaSignupSection() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [layoutType, setLayoutType] = useState<"dc" | "dcc" | "hybrid">("dc");
  const [hardware, setHardware] = useState("");
  const [experienceLevel, setExperienceLevel] = useState<"beginner" | "intermediate" | "advanced">("beginner");
  const [submitted, setSubmitted] = useState(false);
  // Honeypot field — invisible to humans, bots will fill it in
  const [website, setWebsite] = useState("");
  // Track when the form was loaded for timing check
  const [formLoadedAt] = useState(() => Date.now());

  const signup = trpc.beta.signup.useMutation({
    onSuccess: () => {
      setSubmitted(true);
      toast.success("You're on the list! We'll be in touch soon.");
    },
    onError: (err) => {
      if (err.message.includes("already been registered")) {
        toast.info("You're already signed up! We'll be in touch when the beta is ready.");
      } else {
        toast.error(err.message || "Something went wrong. Please try again.");
      }
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    signup.mutate({
      name,
      email,
      layoutType,
      hardware: hardware || undefined,
      experienceLevel,
      website, // honeypot
      _loadedAt: formLoadedAt, // timing check
    });
  };

  if (submitted) {
    return (
      <section id="beta" className="py-24 lg:py-32 scroll-mt-20 bg-background">
        <div className="container">
          <div className="max-w-lg mx-auto text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 mx-auto mb-6">
              <Check className="h-8 w-8" />
            </div>
            <h2 className="text-3xl font-bold text-gray-900 mb-4">You're in.</h2>
            <p className="text-gray-500">
              Thanks for signing up! We'll be in touch when the next beta build is ready.
              We only email when there's something worth saying.
            </p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section id="beta" className="py-24 lg:py-32 scroll-mt-20 bg-background">
      <div className="container">
        <div className="max-w-2xl mx-auto">
          <div className="text-center mb-12">
            <p className="text-sm font-semibold uppercase tracking-widest text-emerald-600 mb-3">Join the Beta</p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-gray-900 mb-4">
              Get early access. Free during beta.
            </h2>
            <p className="text-gray-500 text-lg">
              No credit card. No commitment. Tell us about your layout and we'll be in touch.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="rounded-2xl border border-gray-200 bg-white p-6 sm:p-8 space-y-5 shadow-sm">
            <div className="grid sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  className="w-full rounded-lg border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-400 transition-all"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-lg border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-400 transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Layout Type</label>
              <div className="flex gap-3">
                {(["dc", "dcc", "hybrid"] as const).map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setLayoutType(type)}
                    className={`flex-1 rounded-lg border px-4 py-2.5 text-sm font-medium transition-all ${
                      layoutType === type
                        ? "border-emerald-400 bg-emerald-50 text-emerald-700"
                        : "border-gray-200 text-gray-500 hover:border-emerald-200 hover:text-gray-700"
                    }`}
                  >
                    {type === "dc" ? "DC" : type === "dcc" ? "DCC" : "Hybrid"}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Hardware (optional)</label>
              <input
                type="text"
                value={hardware}
                onChange={(e) => setHardware(e.target.value)}
                placeholder="e.g. Roco Z21, Raspberry Pi 4, DCC-EX"
                className="w-full rounded-lg border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-400 transition-all"
              />
            </div>

            {/* Honeypot field — hidden from humans via CSS, bots will fill it in */}
            <div className="absolute opacity-0 top-0 left-0 h-0 w-0 -z-10 overflow-hidden" aria-hidden="true" tabIndex={-1}>
              <label htmlFor="website">Website</label>
              <input
                type="text"
                id="website"
                name="website"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                tabIndex={-1}
                autoComplete="off"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Experience Level</label>
              <div className="flex gap-3">
                {(["beginner", "intermediate", "advanced"] as const).map((level) => (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setExperienceLevel(level)}
                    className={`flex-1 rounded-lg border px-4 py-2.5 text-sm font-medium capitalize transition-all ${
                      experienceLevel === level
                        ? "border-emerald-400 bg-emerald-50 text-emerald-700"
                        : "border-gray-200 text-gray-500 hover:border-emerald-200 hover:text-gray-700"
                    }`}
                  >
                    {level}
                  </button>
                ))}
              </div>
            </div>

            <Button
              type="submit"
              disabled={signup.isPending}
              className="w-full rounded-lg bg-emerald-600 px-8 py-3 text-sm font-semibold text-white hover:bg-emerald-700 hover:shadow-lg hover:shadow-emerald-200 transition-all disabled:opacity-50"
            >
              {signup.isPending ? "Submitting..." : "Join the Beta"}
              <ArrowRight className="h-4 w-4 ml-2" />
            </Button>

            <p className="text-xs text-center text-gray-400">
              We'll only email you when there's something worth saying. No spam, ever.
            </p>
          </form>
        </div>
      </div>
    </section>
  );
}

// ─── Footer ──────────────────────────────────────────────────────────────────

function Footer() {
  return (
    <footer className="border-t border-gray-200 bg-white py-12">
      <div className="container">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold tracking-tight text-gray-900">HEADCODE</span>
            <span className="text-xs text-gray-400">&middot; Built by a modeller, for modellers.</span>
          </div>
          <p className="text-xs text-gray-400">
            &copy; {new Date().getFullYear()} Headcode. Made in the UK.
          </p>
        </div>
      </div>
    </footer>
  );
}

// ─── Main Page ───────────────────────────────────────────────────────────────

export default function Home() {
  return (
    <div className="min-h-screen">
      <Navbar />
      <HeroSection />
      <StatsBar />
      <DarkToLightTransition />
      <FeaturesSection />
      <ModeTabsSection />
      <PricingSection />
      <HardwareSection />
      <BetaSignupSection />
      <Footer />
    </div>
  );
}
