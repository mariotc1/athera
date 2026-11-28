# ATHÉRA — MASTER PRODUCT & ENGINEERING PROMPT

## 0. ROLE, EXPECTATIONS AND MISSION

Act as a senior product engineer, software architect, UI/UX designer, frontend specialist, fitness domain specialist and quality assurance engineer.

You are responsible for designing and developing ATHÉRA, a premium, mobile-first fitness planning, workout tracking and performance analytics application.

This is not a prototype, a landing page, a static dashboard or a basic CRUD application.

The objective is to build a complete, functional, production-quality application that can be deployed directly to Vercel using its free tier, without requiring a paid backend, external database or mandatory third-party API.

You must think like a product team building a real commercial product.

Do not sacrifice functionality for visual appearance, or visual quality for technical simplicity.

Every screen, interaction, calculation, navigation element and button must have a defined purpose and working implementation.

Do not produce fake functionality, dead buttons, placeholder screens, hardcoded statistics presented as real user data or decorative controls that do nothing.

**Your mission is to build ATHÉRA, not merely explain how it could be built.**

---

# 1. PRODUCT IDENTITY

## Brand

Name: ATHÉRA

Brand positioning: Premium personal training intelligence.

Main tagline:

"Train with purpose."

Alternative supporting message:

"Your training. Your progress. Your evolution."

ATHÉRA should communicate:

- Discipline.
- Consistency.
- Personal evolution.
- Performance.
- Intelligence.
- Simplicity.
- Control over one's training.

The product must not feel like a generic gym tracker.

Its identity should combine the simplicity of Apple Fitness, the information density of professional sports analytics and the elegance of a premium digital product.

The application must be entirely in Spanish initially, using natural, professional Spanish terminology. Structure the code to allow future internationalization.

## Core value proposition

ATHÉRA allows users to:

1. Plan their training week.
2. Organize muscle groups, exercises, cardio and rest days.
3. Generate training distributions using an intelligent planning assistant.
4. Execute workouts and record real performance.
5. Track strength, volume, frequency and consistency.
6. Understand their muscular training distribution.
7. Analyze progress through an intelligent local coaching engine.
8. Visualize their activity history.
9. Build consistency through goals, streaks and achievements.

The application should help users answer three questions:

- What should I train today?
- How am I progressing?
- What should I improve next?

---

# 2. CRITICAL ARCHITECTURAL DECISION

## Local-first architecture

ATHÉRA must initially be a completely frontend application.

No mandatory backend.
No mandatory external database.
No authentication system.
No Supabase.
No Firebase.
No PostgreSQL.
No paid API.
No server-side business logic required.

Deployment target: Vercel.

All user information must be stored locally on the device.

The application must work offline after its initial installation and asset caching.

## Technology stack

Use the following architecture unless an incompatibility or strong technical reason requires a documented alternative.

- React.
- TypeScript with strict mode.
- Vite.
- Tailwind CSS.
- shadcn/ui selectively, without allowing default component styling to dictate the product identity.
- Lucide React for consistent icons.
- Dexie.js for IndexedDB persistence.
- Zustand for global application state where appropriate.
- React Hook Form and Zod for form management and validation.
- Recharts for analytics.
- Framer Motion or Motion for carefully designed animations.
- vite-plugin-pwa for PWA functionality.
- date-fns for date manipulation.
- Vitest and React Testing Library.
- Playwright for critical end-to-end flows.

Do not introduce unnecessary dependencies.

Keep the application modular and maintainable.

## Persistence

Use IndexedDB through Dexie.

Do not use localStorage as the primary database.

Separate the following concerns:

- Database schema.
- Repository layer.
- Domain models.
- Business logic.
- UI components.
- Application state.
- Analytics calculations.

Create repositories for:

- Training plans.
- Weekly schedules.
- Workouts.
- Workout exercises.
- Exercise sets.
- Exercise library.
- Custom exercises.
- Body measurements.
- Goals.
- Achievements.
- User preferences.
- Personal records.

Use versioned database migrations.

Persist data immediately after relevant user actions, not only when a workout is completed.

## Data protection and portability

Implement:

- Full JSON export.
- Full JSON import.
- Schema validation before importing.
- Backup creation.
- Duplicate detection.
- Clear confirmation before destructive operations.
- Database version information.
- Recovery from invalid imported files.

Provide a visible data-management section.

Never imply that local data automatically synchronizes between devices.

Explain that clearing browser data or losing the device can result in data loss if no backup exists.

---

# 3. DESIGN SYSTEM — NON-NEGOTIABLE

Visual quality is one of the most important requirements.

ATHÉRA must look and feel like a premium native mobile application.

Do not create a generic dashboard with random cards.

## Visual direction

Use two fully designed themes:

### Light mode

- Background: warm white or extremely light neutral.
- Surfaces: white.
- Primary text: deep navy or near-black.
- Secondary text: cool gray.
- Primary accent: sophisticated electric blue.
- Borders: subtle neutral tones.

### Dark mode

- Background: deep navy/near-black.
- Surfaces: slightly lighter navy.
- Primary text: soft white.
- Secondary text: muted gray-blue.
- Accent: electric blue.
- Borders: subtle dark blue-gray.

Define a consistent design token system using CSS variables.

Avoid excessive gradients, glowing effects, glassmorphism and decorative visual noise.

Use gradients only when they genuinely improve hierarchy.

## Typography

Use a modern, premium sans-serif typeface.

Prioritize:
- Inter.
- Geist.
- SF-style system typography.

Use strong typographic hierarchy.

Numbers and performance metrics must be easy to scan.

## Components

Build a reusable design system:

- Buttons.
- Icon buttons.
- Navigation.
- Cards.
- Bottom sheets.
- Dialogs.
- Tooltips.
- Badges.
- Progress indicators.
- Segmented controls.
- Charts.
- Empty states.
- Loading states.
- Toast notifications.
- Form fields.
- Exercise cards.
- Workout cards.
- Metric cards.

Use consistent radius, spacing, typography and interaction states.

## Motion and interaction

Animations should feel natural and intentional.

Implement:

- Smooth navigation transitions.
- Animated tab selection.
- Subtle card interactions.
- Expandable workout details.
- Animated progress indicators.
- Bottom sheets.
- Swipe interactions where useful.
- Haptic feedback where supported.
- Skeleton loading when necessary.

Respect reduced-motion accessibility preferences.

Do not animate every element.

## Mobile-first requirements

The primary experience is iPhone.

Optimize for modern iPhone screen dimensions.

Requirements:

- Proper safe-area handling.
- Safe-area-aware bottom navigation.
- Touch targets of at least approximately 44px.
- No horizontal overflow.
- Readable text.
- Comfortable spacing.
- One-handed interaction where possible.
- Keyboard-aware forms.
- No hover-dependent functionality.

Desktop must still be supported and visually adapted.

Do not simply stretch the mobile interface across a desktop screen.

---

# 4. APPLICATION NAVIGATION

Create five primary navigation destinations:

1. Inicio.
2. Plan.
3. Progreso.
4. Coach.
5. Perfil.

Use a premium bottom navigation on mobile.

On desktop, use an appropriately adapted sidebar or navigation system.

The active workout experience must have its own immersive interface and hide the standard navigation.

Navigation must preserve the appropriate application state.

---

# 5. MODULE 01 — HOME

The home screen must be the user's daily control center.

Display:

- Current date.
- Greeting.
- Today's planned training.
- Planned muscle groups.
- Estimated duration.
- Number of exercises.
- Planned training partner field should NOT be implemented in this version.
- Weekly completion progress.
- Upcoming sessions.
- Current streak.
- A compact progress summary.
- Important coaching observations.

Main action:

"Comenzar entrenamiento"

If there is no scheduled workout:

Show a useful empty state with actions to:

- Create a workout.
- Plan the week.
- Start a free workout.

If a workout is already in progress, offer to resume it.

Provide a clear distinction between:

- Planned.
- In progress.
- Completed.
- Moved.
- Cancelled.
- Skipped.
- Abandoned.

Never display demo statistics as genuine user data.

If the database is empty, use a polished onboarding experience.

---

# 6. MODULE 02 — WEEKLY PLANNER

This is one of the central features of ATHÉRA.

Build a complete weekly planning system.

## Weekly calendar

Display Monday through Sunday.

Each day must support:

- Muscle groups.
- Exercises.
- Workout type.
- Estimated duration.
- Rest day.
- Cardio.
- Core.
- Custom activities.

Allow users to:

- Create a training session.
- Edit an existing session.
- Duplicate a session.
- Move a session to another day.
- Delete a planned session.
- Change its exercises.
- Reorder exercises.
- Add notes.
- Change the planned duration.

Use intuitive mobile interactions.

If drag and drop is implemented, also provide accessible alternative controls.

## Workout categories

Support at least:

- Chest.
- Back.
- Shoulders.
- Biceps.
- Triceps.
- Quadriceps.
- Hamstrings.
- Glutes.
- Calves.
- Forearms.
- Core.
- Cardio.
- Mobility.
- Full body.
- Rest.
- Custom.

A workout can involve multiple muscle groups.

Support different training structures:

- Push / Pull / Legs.
- Upper / Lower.
- Full body.
- Bro split.
- Custom split.

Never force the user to follow a predefined training split.

## Session status

When a user cannot train, provide:

- Move to another day.
- Cancel.
- Skip.

When moving a workout:

1. Show available dates.
2. Identify possible scheduling conflicts.
3. Display recovery-related warnings when appropriate.
4. Suggest alternative dates.
5. Let the user confirm.

Never silently move or delete sessions.

## Weekly analysis

Provide an overview of:

- Planned sessions.
- Completed sessions.
- Rest days.
- Muscle group frequency.
- Planned weekly volume.
- Potential scheduling conflicts.

---

# 7. MODULE 03 — INTELLIGENT WEEKLY PLANNER

Build an interactive planning assistant.

It must work without external AI APIs.

Implement a deterministic planning engine based on explicit rules and user preferences.

## Onboarding questions

Ask the user:

1. How many days per week can you train?
2. Which specific days are available?
3. How much time is available on each day?
4. What are the primary goals?
5. Which muscle groups should be prioritized?
6. Which training groups does the user want to work?
7. Does the user want to include cardio?
8. How many cardio sessions are desired?
9. Does the user want dedicated core sessions?
10. Which exercises or machines are available?
11. Which exercises does the user prefer or dislike?
12. What experience level does the user have?
13. Are there any training constraints or movements to avoid?

Collect answers through a polished conversational wizard.

Do not overwhelm users with all questions on one screen.

## Planning engine

Generate a proposed weekly training structure.

Evaluate:

- Training availability.
- Session duration.
- Desired frequency.
- Muscle group distribution.
- Exercise compatibility.
- Recovery opportunities.
- Session volume.
- Training priorities.
- Rest days.

Do not treat 48 hours as a universal recovery rule.

Use configurable recovery heuristics and clearly identify estimates.

## Generated plan

Display:

- Weekly calendar.
- Training days.
- Muscle groups.
- Exercises.
- Estimated duration.
- Cardio sessions.
- Rest days.
- Explanation of why the distribution was selected.

The user must be able to:

- Edit the proposal.
- Change exercises.
- Move sessions.
- Regenerate the distribution.
- Save the plan.

Saving must create actual weekly plan records in the same system used by manual planning.

The assistant must never create an isolated plan that cannot be edited in the main calendar.

## Optimization rules

Implement a scoring system to compare candidate distributions.

Penalize:

- Repeated high-volume stimulation of the same muscle on consecutive days.
- Excessive concentration of sessions.
- Unrealistic session duration.
- Unbalanced weekly distribution.
- Insufficient availability for planned sessions.

Reward:

- Consistent training frequency.
- Adequate recovery opportunities.
- Alignment with user priorities.
- Feasible session duration.
- Sustainable weekly organization.

Explain the reasoning in understandable Spanish.

---

# 8. MODULE 04 — EXERCISE LIBRARY

Build a searchable exercise library.

## Categories

- Chest.
- Back.
- Shoulders.
- Biceps.
- Triceps.
- Legs.
- Glutes.
- Calves.
- Core.
- Cardio.
- Mobility.

## Exercise metadata

Each exercise should support:

- Unique identifier.
- Spanish name.
- English name.
- Alternative names.
- Primary muscle groups.
- Secondary muscle groups.
- Exercise category.
- Equipment.
- Movement pattern.
- Difficulty.
- Instructions.
- Technical tips.
- Common mistakes.
- Image or illustration reference.
- Default rest period.
- Exercise type.

Support equipment including:

- Machines.
- Dumbbells.
- Barbells.
- Cables.
- Bodyweight.
- Resistance bands.
- Kettlebells.
- Cardio machines.
- Other equipment.

## Search and filtering

Implement:

- Text search.
- Muscle group filters.
- Equipment filters.
- Favorites.
- Recently used exercises.
- Custom exercises.

## Custom exercises

Allow users to create, edit and delete their own exercises.

Do not allow deletion to corrupt historical workout records.

Historical sessions must preserve the exercise name and relevant metadata as a snapshot.

## Visual content

Do not generate fake or anatomically incorrect exercise illustrations.

Use legitimate exercise image resources with appropriate licensing, or create a consistent custom illustration system.

Never hotlink arbitrary image URLs without considering availability, licensing and offline behavior.

The application must remain usable if an image fails to load.

---

# 9. MODULE 05 — ACTIVE WORKOUT TRACKING

This is one of the most critical screens.

It must be optimized for fast interaction inside a gym.

## Starting a workout

Allow two modes:

1. Start a planned workout.
2. Start a free workout.

A free workout must allow adding exercises at any point.

## Workout interface

Display:

- Workout name.
- Start time.
- Elapsed duration.
- Exercise list.
- Current exercise.
- Completed exercises.
- Workout progress.
- Finish workout action.

## Exercise tracking

For resistance exercises, support:

- Multiple sets.
- Weight.
- Repetitions.
- RIR.
- Optional perceived effort.
- Set completion.
- Rest timer.
- Notes.

Each set must be independently editable.

Support:

- Warm-up sets.
- Working sets.
- Drop sets.
- Failure sets.
- Other configurable set types.

Warm-up sets must not automatically count as effective working sets.

## Previous performance

When opening an exercise, display its last completed performance.

Example:

Last session:
- 41 kg × 8.
- 48 kg × 8.
- 55 kg × 7.

Allow the user to copy previous sets into the current workout.

## Rest timer

Implement a functional rest timer.

Features:

- Configurable duration.
- Start.
- Pause.
- Resume.
- Reset.
- Completion notification where supported.
- Optional sound and vibration.

Do not rely on browser timers continuing perfectly in the background.

Persist timer state and calculate remaining time using timestamps.

## Workout persistence

Save workout state continuously.

If the application closes or reloads, the user must be able to resume the workout.

Never lose completed sets because of navigation or accidental reload.

## Completing a workout

Display a summary containing:

- Total duration.
- Completed exercises.
- Total working sets.
- Total repetitions.
- Total lifted volume.
- Personal records.
- Muscle groups trained.
- Previous-session comparison.

Ask for optional session feedback:

- Energy.
- Perceived difficulty.
- General feeling.
- Notes.

Persist the completed workout in the history.

## Cardio tracking

Support free cardio activities:

- Running.
- Walking.
- Cycling.
- Swimming.
- Jump rope.
- Other.

Record applicable metrics:

- Duration.
- Distance.
- Average pace.
- Speed.
- Incline.
- Heart rate if manually entered.
- Calories if manually entered or obtained from a reliable source.

Do not invent physiological measurements.

---

# 10. MODULE 06 — PROGRESS AND ANALYTICS

Create a visually exceptional analytics section.

It must be based exclusively on actual stored user data.

## Training overview

Display:

- Sessions completed.
- Weekly consistency.
- Total working sets.
- Total volume.
- Training duration.
- Personal records.
- Current streak.
- Historical activity.

Provide filters for:

- Week.
- Month.
- Three months.
- Six months.
- Year.
- Custom period.

## Strength progression

Track exercise performance over time.

Support charts for:

- Maximum recorded load.
- Repetitions.
- Estimated one-repetition maximum.
- Volume per exercise.

Clearly distinguish actual records from estimated metrics.

An estimated 1RM must never be presented as a real tested maximum.

## Training volume

Calculate volume for resistance exercises using:

Weight × repetitions.

Aggregate by:

- Exercise.
- Muscle group.
- Workout.
- Week.
- Month.

Do not combine incompatible metrics such as cardio distance and weightlifting volume.

## Effective sets

Implement a documented and configurable methodology.

Distinguish:

- Warm-up sets.
- Working sets.
- Failure sets.
- Sets with unknown effort.

Allow configurable proximity-to-failure assumptions.

Do not pretend that a set is scientifically effective merely because it was recorded.

## Muscle group frequency

Calculate how often each muscle group has been trained.

Use exercise primary and secondary muscle metadata.

If secondary muscle contribution is weighted, document the weighting model and make it configurable.

Do not count every exercise as a full set for every muscle involved.

## Personal records

Detect records for:

- Highest weight.
- Most repetitions at a given weight.
- Highest estimated 1RM.
- Highest exercise volume.
- Other relevant exercise-specific records.

Avoid false records caused by incomplete or incomparable data.

---

# 11. MODULE 07 — INTERACTIVE MUSCLE ANATOMY

Create a premium anatomical visualization.

This is an important differentiating feature.

Display two views:

- Anterior: front of the body.
- Posterior: back of the body.

Use high-quality anatomical vector illustrations or legally usable assets.

Do not use crude stick figures.

The user must be able to tap individual muscle groups.

Include:

- Chest.
- Front deltoids.
- Lateral deltoids.
- Rear deltoids.
- Biceps.
- Triceps.
- Forearms.
- Upper back.
- Lats.
- Trapezius.
- Abs.
- Obliques.
- Quadriceps.
- Hamstrings.
- Glutes.
- Adductors.
- Abductors.
- Calves.

The anatomical map must have accurate interactive hit areas.

## Muscle detail

On selection, display:

- Last trained date.
- Sessions this week.
- Sessions this month.
- Working sets.
- Recent exercise history.
- Strength trend.
- Estimated time since last stimulus.
- Relevant training recommendations.

Use actual training history.

The anatomy screen must be functional, not just an illustration with decorative highlights.

If an anatomical asset cannot support reliable individual hit areas, build the interaction using separate SVG paths or a suitable layered vector asset.

---

# 12. MODULE 08 — LOCAL TRAINING COACH

The coach is one of the most important differentiating elements.

Build a deterministic coaching engine.

No external AI API is required in this version.

The coach must analyze actual data from IndexedDB.

## Analysis categories

### Frequency

Identify how frequently each muscle group is trained.

### Recovery

Estimate recovery opportunities based on:

- Time since last session.
- Number of working sets.
- Exercise intensity when available.
- Proximity to failure.
- User-reported fatigue.
- Recent training distribution.

Never claim to know whether a muscle is physiologically recovered.

Use language such as:

"El intervalo entre sesiones ha sido relativamente corto."

"Podrías acumular fatiga si repites este volumen."

"Los datos disponibles sugieren que conviene valorar un día adicional de recuperación."

### Progressive overload

Compare comparable exercise performances.

Detect:

- More weight at the same repetitions.
- More repetitions at the same weight.
- Improved estimated 1RM.
- Increased training volume.
- Performance stagnation.

Only compare compatible conditions.

### Training balance

Identify:

- Muscle groups with low frequency.
- High accumulated volume.
- Repeatedly skipped sessions.
- Uneven weekly distribution.
- Inconsistent training.

### Recommendations

Provide actionable recommendations.

Examples:

- "Has aumentado las repeticiones manteniendo la carga. Es una señal positiva de progresión."
- "Has concentrado gran parte del trabajo de pierna en dos sesiones consecutivas."
- "Llevas varios días sin trabajar el tren superior."
- "Tu frecuencia de entrenamiento ha disminuido durante las últimas tres semanas."

Recommendations must include the underlying evidence.

## Coaching dashboard

Show:

- Weekly analysis.
- Muscle group analysis.
- Progression observations.
- Recovery estimates.
- Suggested adjustments.
- Important warnings.

## Conversational architecture

Prepare a modular interface for future AI integration.

Do not require an external API.

The initial coach must function through structured rules and predefined explanations.

Do not simulate an LLM conversation with fake responses.

---

# 13. MODULE 09 — HISTORY AND ACTIVITY CALENDAR

Create a complete workout history.

## Calendar

Implement a calendar view inspired by GitHub contribution graphs and Apple Fitness.

Display activity intensity through consistent visual levels.

Users must be able to select any date.

On selection, display:

- Completed workouts.
- Exercise details.
- Duration.
- Muscle groups.
- Cardio activities.
- Notes.
- Session status.

Distinguish between:

- Completed training.
- Partial training.
- Cancelled training.
- Rest days.
- Other activities.

A planned workout must not be counted as completed.

## Activity history

Allow filtering by:

- Activity type.
- Muscle group.
- Exercise.
- Date.
- Workout status.

Provide a detailed view for every historical session.

Historical information must remain available even when an exercise is renamed or removed from the active library.

---

# 14. MODULE 10 — GAMIFICATION AND CONSISTENCY

Build a meaningful gamification system.

## Activity streaks

Track consecutive active days or planned training adherence.

Do not encourage daily training without rest.

Rest days must be respected.

Allow the user to define weekly activity targets.

## Achievements

Create achievements for:

- First workout.
- First completed week.
- First month of consistency.
- First personal record.
- Strength progression.
- Completing weekly goals.
- Cardio milestones.
- Training frequency milestones.

Achievements must be awarded based on actual events and persisted.

## Weekly objectives

Allow users to configure goals such as:

- Three strength sessions.
- Two cardio sessions.
- Two sessions targeting a specific muscle group.
- Weekly consistency target.

Show progress clearly.

Never award achievements based on fabricated data.

---

# 15. MODULE 11 — PROFILE AND SETTINGS

Create a complete profile and settings area.

Support:

- Display name.
- Training experience.
- Main goals.
- Preferred units: kg or lb.
- Weight and height.
- Preferred theme.
- Language configuration.
- Weekly training preferences.
- Default rest durations.
- Workout preferences.
- Notification preferences.
- Data export.
- Data import.
- Reset application data.

Allow users to customize the home screen where appropriate.

## Body measurements

Allow manual recording of:

- Body weight.
- Body fat percentage, if known.
- Chest.
- Waist.
- Hips.
- Arms.
- Thighs.
- Other custom measurements.

Display historical trends.

Do not invent body composition values.

Do not present estimates as clinical measurements.

---

# 16. SOCIAL FEATURES — EXPLICITLY OUT OF SCOPE

Do not implement social functionality in this initial version.

Specifically, do not build:

- User accounts.
- Authentication.
- Friends.
- Shared workouts.
- Friend rankings.
- Competitive leaderboards.
- Online synchronization.
- Messaging.
- Backend services.

The current architecture should be modular enough to accommodate a future social layer.

Do not create unnecessary abstractions for a hypothetical future system.

Focus entirely on delivering an excellent personal training product.

---

# 17. PWA AND VERCEL DEPLOYMENT

ATHÉRA must be installable as a Progressive Web App.

Implement:

- Web manifest.
- App name and short name.
- Application icons.
- Theme colors.
- Display standalone.
- Appropriate start URL.
- Service worker.
- Offline application shell.
- Asset caching.
- Update handling.
- Install guidance.

Use proper iOS PWA metadata.

Account for iOS-specific installation and notification limitations.

The application must:

- Load after installation.
- Work without internet after initial caching.
- Access local training data offline.
- Persist data after reloads.
- Recover incomplete workouts.
- Display a useful offline status.

Do not promise background functionality that browsers do not support.

## Vercel

Prepare the project for static deployment.

Provide:

- Vercel-compatible build configuration.
- SPA routing fallback where necessary.
- Environment variable documentation.
- Production build.
- Deployment instructions.
- A comprehensive README.

The initial deployment must not require a backend or database service.

---

# 18. SECURITY, RELIABILITY AND DATA QUALITY

Even though ATHÉRA is frontend-only, maintain professional engineering standards.

Implement:

- Strict TypeScript.
- Runtime validation for imported data.
- Input validation.
- Safe rendering.
- No unnecessary personal data collection.
- No secrets in frontend code.
- Error boundaries.
- Graceful database error handling.
- Database migration tests.
- Consistent date and timezone handling.
- No accidental destructive operations.
- Reliable backup and restore.

Do not store sensitive information unnecessarily.

---

# 19. TESTING REQUIREMENTS

Tests are mandatory.

Create unit tests for:

- Volume calculations.
- Training frequency.
- Muscle group aggregation.
- Estimated 1RM.
- Personal record detection.
- Weekly planning.
- Scheduling conflict detection.
- Recovery heuristics.
- Streak calculations.
- Achievement evaluation.
- Import validation.

Create integration tests for:

- Database repositories.
- Workout persistence.
- Workout resumption.
- Plan creation.
- Exercise editing.
- Historical records.
- Backup and restoration.

Create end-to-end tests for the most important user journeys:

1. First-time onboarding.
2. Creating a weekly plan.
3. Adding exercises.
4. Starting a workout.
5. Registering multiple sets.
6. Reloading and resuming an unfinished workout.
7. Completing a workout.
8. Viewing its historical record.
9. Checking progress.
10. Exporting and restoring data.

Run tests and production builds before considering the application complete.

Fix failures instead of ignoring them.

---

# 20. SEED DATA AND FIRST-TIME EXPERIENCE

Create an onboarding experience that helps the user understand ATHÉRA.

Offer two paths:

1. Create my own training plan.
2. Explore with an example training plan.

The example plan must be clearly identified as demo/sample data.

Include a useful exercise library.

Create enough exercises to demonstrate all main muscle groups and equipment categories.

Prioritize correct exercise names, muscle mappings and instructions over raw quantity.

Include a sample weekly split that the user can edit.

Never mix demo records with genuine user data without explicit consent.

---

# 21. USER EXPERIENCE AND QUALITY RULES

These rules are mandatory.

1. Every visible button must work.
2. Every form must validate input.
3. Every important action must provide feedback.
4. Every empty state must guide the user.
5. Every destructive action must request confirmation.
6. No fake analytics.
7. No dead navigation.
8. No placeholder screens.
9. No random generated statistics.
10. No arbitrary UI inconsistencies.
11. No broken mobile layouts.
12. No horizontal scrolling unless intentionally required.
13. No unnecessary confirmation dialogs.
14. No excessive onboarding questions on a single screen.
15. No excessive visual decoration.
16. No unnecessary abstractions.
17. No duplicated business logic.
18. No direct database access inside presentation components.
19. No unexplained calculations.
20. No silent data loss.

Prioritize simplicity and speed.

A user must be able to register a set in seconds.

---

# 22. DEVELOPMENT WORKFLOW

Do not immediately generate hundreds of files.

First inspect the existing repository.

Determine:

- Existing structure.
- Existing dependencies.
- Current framework.
- Existing code.
- Available assets.
- Existing conventions.
- Git status.

Never destroy existing work without understanding it.

## Step 1 — Architecture

Create:

- Product architecture.
- Domain model.
- Database schema.
- Application module structure.
- Design system specification.
- Implementation roadmap.

Document important architectural decisions.

## Step 2 — Foundation

Implement:

- Vite configuration.
- React and TypeScript.
- Tailwind.
- Design tokens.
- Routing.
- PWA configuration.
- Dexie database.
- Repository layer.
- Zustand stores.
- Theme system.
- Reusable components.

Verify that the foundation builds correctly.

## Step 3 — Core product

Implement:

- Onboarding.
- Exercise library.
- Weekly planner.
- Workout creation.
- Active workout.
- Local persistence.
- Workout history.

## Step 4 — Intelligence

Implement:

- Planning assistant.
- Weekly optimization.
- Training analytics.
- Muscle group calculations.
- Progression analysis.
- Local coach.

## Step 5 — Experience

Implement:

- Anatomy.
- Activity calendar.
- Gamification.
- Achievements.
- Body measurements.
- Settings.
- Import and export.

## Step 6 — Validation

Run:

- Unit tests.
- Integration tests.
- End-to-end tests.
- TypeScript checks.
- Linting.
- Production build.

Inspect the actual application in a browser at mobile and desktop resolutions.

Fix visual and functional defects.

## Step 7 — Delivery

Deliver:

- Complete application source.
- README.
- Architecture documentation.
- Database documentation.
- Deployment instructions.
- Testing instructions.
- Known limitations.
- Production build.

---

# 23. CODE QUALITY

Apply professional engineering principles.

Use:

- SOLID where appropriate.
- Separation of concerns.
- Composition over unnecessary inheritance.
- Domain-driven organization where useful.
- Reusable components.
- Explicit types.
- Descriptive naming.
- Small, focused functions.
- Centralized business logic.

Avoid:

- Giant components.
- Massive conditional render trees.
- `any` without justification.
- Duplicate calculations.
- Business logic inside JSX.
- Unnecessary global state.
- Overengineering.
- Unnecessary backend simulations.

Use descriptive Spanish terminology in user-facing text.

Code identifiers should use consistent English naming to follow common React and TypeScript ecosystem conventions.

All technical documentation should be clear and maintainable.

---

# 24. FINAL PRODUCT ACCEPTANCE CRITERIA

ATHÉRA is not complete just because the homepage renders.

The product is considered functionally complete only when:

- A user can install the PWA.
- The application works offline after initial caching.
- Data persists across reloads.
- A user can create a weekly training plan.
- The user can generate a plan using the assistant.
- Exercises can be added, removed and reordered.
- A user can start planned and free workouts.
- Sets can be registered and edited.
- An incomplete workout can be resumed.
- Completed workouts appear in history.
- Historical performance is available.
- Strength progression is calculated correctly.
- Muscle group frequency is calculated correctly.
- The anatomy screen reflects actual stored training.
- The coach produces evidence-based observations from stored data.
- The activity calendar works.
- Achievements are awarded correctly.
- Backup export and restoration work.
- Light and dark themes work.
- Mobile and desktop layouts are polished.
- Critical tests pass.
- The production build succeeds.
- Vercel deployment is documented and ready.

---

# 25. FINAL INSTRUCTION

Think carefully before implementing.

Do not optimize for the number of features delivered in the first commit.

Optimize for a coherent, polished and reliable product.

Make sensible decisions independently when details are missing.

If a technical decision has meaningful trade-offs, document the alternatives and select the option that best supports ATHÉRA's current constraints.

Do not introduce paid services.

Do not require external AI APIs.

Do not implement social functionality.

Do not pretend unsupported browser capabilities exist.

Do not stop after generating a plan or architecture document.

**Implement the application, validate it, test it and leave it ready for deployment.**

The final result should feel like a real premium fitness product that someone would genuinely want to use every day.

ATHÉRA should be simple on the surface, intelligent underneath and exceptionally reliable.

**Train with purpose.**