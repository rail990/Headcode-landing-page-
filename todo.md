# Project TODO

- [x] Hero section with bold headline, animated layout diagram, and CTA button
- [x] Feature highlights section (Crash Blocking, Signal Logic, Route Setting, Hybrid DC/DCC)
- [x] Interactive "Which mode is right for you?" tab section (DC, DCC, Hybrid)
- [x] Pricing tiers section (Starter £5, DCC Hobbyist £12, DCC Enthusiast £22, Hybrid £28, Club £55)
- [x] Beta sign-up form (name, email, layout type, hardware, experience level)
- [x] Compatible hardware section with purchase links (Roco Z21, Raspberry Pi, DR4088, L298N, DCC-EX)
- [x] Social proof / stats bar (under 50ms, DC+DCC, free during beta)
- [x] Sticky top navigation with smooth scroll links
- [x] Owner notification on new beta sign-up
- [x] Database table for beta sign-up entries
- [x] Elegant, polished styling throughout
- [x] Dark theme consistent with railway/tech aesthetic
- [x] Redesign with hybrid dark-to-light theme (dark hero, lighter sections below)
- [x] Add more visual depth, warmth, and personality to the design
- [x] Add server-side rate limiting to beta sign-up endpoint (max 3 submissions per IP per hour)
- [x] Add honeypot field to beta sign-up form (invisible to humans, traps bots)
- [x] Add submission timing check (reject forms submitted in under 3 seconds)
- [x] Add duplicate email prevention (reject if email already signed up)
- [x] Add vitest tests for rate limiting and bot protection
- [x] Add database-level unique constraint on beta_signups.email
- [x] Handle duplicate-key DB errors gracefully in beta signup mutation

## Headcode App — Full Build

### Database & Architecture
- [x] Design and create layouts table (user's layout configurations)
- [x] Design and create tracks table (track segments within a layout)
- [x] Design and create blocks table (track blocks with detection config)
- [x] Design and create signals table (signal types, positions, linked blocks)
- [x] Design and create points/turnouts table (point positions and motor config)
- [x] Design and create routes table (named routes with point/signal sequences)
- [x] Design and create locos table (roster with DCC addresses, speed profiles)
- [x] Add subscriptionTier field to users table (free/starter/hobbyist/enthusiast/hybrid/club)

### Layout Editor
- [x] Visual canvas with click-to-place track placement
- [x] Track segment types (straight, curve, point_left, point_right, buffer, crossover)
- [x] Signal management page with block linking
- [x] Block management with detection method configuration
- [x] Point/turnout configuration (normal/reverse positions via API)
- [x] Save/load layout designs (auto-persisted to database)
- [x] Zoom and pan controls on canvas

### Route Planner
- [x] Route creation UI (name, description, color)
- [x] Point and signal sequence configuration per route (full UI with dropdowns)
- [x] Route conflict detection (visual warning when routes share blocks)
- [x] One-click route setting from control panel

### Signal Configuration
- [x] Signal type selection (2-aspect, 3-aspect, 4-aspect, shunt)
- [x] Signal-to-block linking (protectsBlockId)
- [x] Signal auto-clear configuration
- [x] Manual signal override UI (click to change aspect with warning dialog)

### Block Management & Crash Protection
- [x] Block occupancy state management (clear/occupied/reserved/fault)
- [x] Block reservation system (state: reserved, linked to routes)
- [x] Braking distance configuration per block
- [x] Configurable braking distances (track segments)
- [x] Speed restriction zones (speedLimit per block)
- [x] Manual override for shunting (allowShuntOverride flag)
- [x] Protection rule configuration per block (detection method, braking, speed limit)

### Loco Roster
- [x] Add/edit/delete locos with name, DCC address, manufacturer, model
- [x] Speed profile configuration (maxSpeed per loco)
- [x] DC block assignment for analogue locos (dcBlockId)
- [x] Loco function mapping (JSON functions field)

### Control Panel
- [x] Throttle control per loco (speed slider + direction toggle)
- [x] Route setting buttons with status indicators
- [x] Signal overview panel (all signals with current aspect)
- [x] Block occupancy display (state badges per block)
- [x] Emergency stop button (all trains on layout)
- [x] Simulation mode with animated train movement (locos move through blocks visually)
- [x] Tablet-optimised responsive layout (larger touch targets, responsive grid, compact mobile header)

### User Accounts & Subscriptions
- [x] Dashboard layout with sidebar navigation (AppLayout component)
- [x] Subscription tier display (beta access shown in settings)
- [x] Account settings page (profile, subscription, security)
- [x] Layout list (users can have multiple layouts, create dialog)

### Navigation & App Structure
- [x] App routing (landing page vs app dashboard)
- [x] Protected routes requiring login (auth check in all app pages)
- [x] Sidebar navigation for app sections (AppLayout)

### Gaps to Address
- [x] Implement real block reservation/release when routes are set/unset
- [x] Replace hard-coded subscription messaging in Settings with actual subscriptionTier from user
- [x] Expand AppLayout sidebar to include layout-specific navigation links
