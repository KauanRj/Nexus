# Frontend module architecture

This page documents the frontend module boundaries and implementation
conventions. The system-wide view is in
[docs/ARCHITECTURE.md](../../../docs/ARCHITECTURE.md); current timer behavior is
described in [focus-runtime.md](focus-runtime.md). Stage-specific test counts
and line-count tables below are historical snapshots, not current totals.

## Structure before this reorganization

Domain and Dashboard code shared one large feature folder. Domain stores, schemas, forms, and utilities lived under `features/dashboard`, alongside the Dashboard layout, widgets, preferences, and search. Shared infrastructure also had a few scattered locations (`src/services` and empty top-level `components`, `hooks`, `stores`, `types`, and `lib` directories).

```text
src/
├── features/
│   ├── auth/
│   └── dashboard/
│       ├── components/     # Dashboard shell, widgets, and domain forms
│       ├── data/           # DataSource contracts and local composition
│       ├── hooks/
│       ├── layouts/
│       ├── pages/
│       ├── schemas/        # Entity and Dashboard preference schemas together
│       ├── stores/         # Domain and Dashboard stores together
│       └── utils/          # Dashboard and domain helpers together
├── services/               # Authenticated HTTP client
└── test/
```

## Current structure

```text
src/
├── app files and assets
├── features/
│   ├── auth/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── schemas/
│   │   ├── services/       # Authenticated API client and auth operations
│   │   └── stores/
│   ├── agenda/{components,schemas,stores}/
│   ├── dashboard/
│   │   ├── components/     # Shell, widget summaries, preferences, search UI
│   │   ├── data/           # DashboardDataSource contracts and composition
│   │   ├── hooks/          # Dashboard command and viewport behavior
│   │   ├── layouts/
│   │   ├── navigation/
│   │   ├── pages/
│   │   ├── schemas/        # Dashboard widget preferences and schema barrel
│   │   ├── search/         # Dashboard search processing and navigation
│   │   ├── stores/         # Dashboard-only preferences and commands
│   │   └── utils/          # Dashboard-only calculations and search text
│   ├── focus/              # Deadline-based Pomodoro engine and singleton store
│   ├── habits/{components,schemas,stores,utils}/
│   ├── notes/{components,schemas,stores}/
│   ├── projects/{components,constants,schemas,stores,utils}/
│   └── tasks/{components,schemas,stores}/
├── shared/
│   ├── components/         # BottomSheet and persistence feedback
│   ├── data/               # DataResult contract
│   ├── hooks/              # Dismissible overlay behavior
│   ├── persistence/        # Validated storage, recovery, and migrations
│   └── schemas/            # Cross-domain primitive validation schemas
└── test/                   # Test setup, store reset, and storage fixtures
```

## Dependency direction

- Dashboard composition and widgets may depend on domain modules. Domain modules do not import Dashboard components, stores, or data composition.
- Domain stores own their one Zustand instance and import their domain schema plus `shared/persistence`.
- Domain schemas import shared primitive validators. Project colors remain in the projects module because they are a project concept.
- `dashboardDataSource` remains the composition point for the local repositories. It adapts the domain stores to the existing repository contracts and `DataResult` behavior.
- `DataResult`, `BottomSheet`, feedback presentation, dismissible overlay behavior, and validated persistence are shared because multiple real modules consume them.
- The HTTP client remains in `features/auth/services`: it reads the auth store and implements CSRF and bearer-token behavior, so placing it in generic shared infrastructure would reverse the dependency direction.
- Shared runtime modules do not import feature modules. Cross-feature runtime cycles were checked and none were found.

## Persistence and compatibility

Each domain store and the Dashboard preferences store retain their existing Zustand instance, localStorage key, schema, persistence version, migration plan, and recovery behavior. Generic validated storage, migration sequencing, and collection recovery now live in `shared/persistence`; domain-specific schemas and options stay with the owning feature. `localCollectionStorage` is only used by tests and now lives under `src/test`.

The focus timer uses `nexus_focus_timer_v1` (Zustand envelope, persistence version 1) and `nexus_focus_sessions` (the existing raw-array history format). Both use validated persistence and version-0-to-1 container normalization. The prior history value is archived before the first migrated write. Timer state is hydrated only through the explicit `hydrate()` action; importing the store starts no timer and does not write storage. Timer ticks update memory from the absolute deadline but do not write every second. Start, pause, resume, reset, mode changes, and completion are the durable checkpoints.

Completed focus sessions use a durable outbox in the timer snapshot. The outbox is written before appending history, completion IDs are deduplicated on retry, and the outbox item is removed only after history is saved. A failed history write therefore remains retryable via `retryPendingCompletions()` and after reload. Existing history records, IDs, timestamps, and original recovery copies are retained. `FocusCard` now selects timer and history state from the singleton FocusStore and delegates all timer commands to it; it no longer reads or writes the session key directly. The card requests hydration on mount, while hydration is guarded by the store so remounting cannot duplicate sessions. No application-shell or cross-tab timer coordinator is added in this stage.

The two localStorage keys cannot be committed atomically across browser tabs. The outbox and ID deduplication handle reloads and retries in one store instance, but simultaneous completion from stale instances in multiple tabs can still race. Cross-tab locking or a transactional backend is deferred; this stage does not add a global timer or alter the UI.

`dashboardSchemas.ts` retains the Dashboard preference schemas and re-exports entity schemas as a compatibility barrel. New domain code should import its schema from its owning feature. The dashboard data contracts re-export `DataResult` from `shared/data` for existing consumers.

## Conventions for future pages

1. Add page-specific UI and orchestration inside the owning domain feature; do not put domain stores or schemas in `features/dashboard`.
2. Keep reusable domain forms, lists, and domain items beside that domain. Let page-level composition supply repository operations when the component should not know which data source is active.
3. Put a component, hook, validator, or utility in `shared` only after it has multiple real consumers and has no dependency on a feature module.
4. Keep Dashboard-only widgets, preferences, layout, and overview calculations in `features/dashboard`.
5. Add domain fields and persistence configuration to the owning feature, but route dashboard-facing operations through `dashboardDataSource` until another page has its own composition needs.
6. Keep shared contracts small; do not add empty modules or speculative service abstractions for pages that do not exist yet.
7. Keep Pomodoro timing in `features/focus`; Dashboard widgets may consume it, but timer state must not depend on a widget's mount lifecycle.

## Stage 4 regression notes

The application module graph was checked from TypeScript import declarations, excluding tests. It contains no runtime cycles. Shared runtime files have no imports from `features`; task, habit, agenda, note, and project runtime files have no imports from `features/dashboard`.

The line-count comparison uses the baseline audited before the Dashboard decompositions for `DashboardPage` and `DashboardLayout`, and the measurements captured before the widget/search decomposition for the widget rows. The widget rows therefore compare their extracted component files, not the inline JSX that used to be part of `DashboardPage`.

| Component | Before | Current |
| --- | ---: | ---: |
| `DashboardPage` | 506 | 127 |
| `DashboardLayout` | 360 | 69 |
| `TasksCard` | 242 | 92 |
| `TaskSummaryCard` | 145 | 130 |
| `RecentNotesCard` | 74 | 79 |
| `ProjectsCard` | 389 | 161 |
| `HabitsCard` | 314 | 259 |
| `AgendaCard` | 202 | 134 |
| `NoteActionsMenu` | 146 | 135 |
| `GlobalSearch` | 303 | 186 |

Vitest remains at 118 tests and Playwright at 14. Coverage changed from 86.37% of 690 measured lines to 84.26% of 966 measured lines after the coverage include list was updated for the domain moves. The current report tracks 276 additional lines, including domain schemas and forms, the auth service, and the shared UI/persistence modules; those newly measured files bring the aggregate percentage down. The decrease is a broader measurement set, not a loss of executed tests.

Input schemas provide the domain input types and validate persistence recovery, but most store commands still retain their pre-existing imperative validation. Some schemas are stricter than those store methods (for example, the task and event time formats). Applying every schema at the command boundary would change which inputs the current stores accept, so this audit leaves that behavior intact. Treat aligning those validation rules as a separate product decision rather than a mechanical architecture cleanup.

## Accessibility requirements for future modules

- Prefer semantic HTML and native controls. Every interactive control needs a clear accessible name consistent with visible text.
- Keep persistent labels; associate help and validation text with fields and announce important operation outcomes without duplicating announcements.
- Support keyboard operation with a visible focus indicator. Reuse the shared dialog/layer focus infrastructure for initial focus, containment, Escape handling, background inertness, and focus restoration.
- Use semantic color tokens with adequate contrast; never encode status by color alone. Give progress indicators an accessible name and values.
- On mobile, target 44 by 44 CSS pixels where practical, provide a non-drag alternative, and verify reflow at 320 CSS pixels and reduced-motion behavior.
- Add behavior-focused tests using roles and names, run axe on representative states, and complement automated checks with manual assistive-technology testing. Do not disable rules just to silence findings; document justified exceptions and untested states.
