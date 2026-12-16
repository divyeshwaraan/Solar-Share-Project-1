# SolarShare

SolarShare is a browser-based prototype for planning and managing shared rooftop solar in apartment communities. It brings together preliminary roof-layout estimates and community workflows for project planning, resident participation, benefit allocation, monitoring, and financial records.

The application is intended for demonstration and exploration. Its outputs are estimates, and its community data is stored in the browser rather than a shared production service.

## Product capabilities

### Rooftop planning and solar estimates

- Configure roof dimensions, panel dimensions, panel spacing, wattage, installation cost, and roof obstacles.
- Preview a simplified isometric roof layout with suggested panel placement.
- Optionally select or capture a roof image as a visual reference. Images are not uploaded or analyzed.
- Estimate system capacity, energy generation, installation cost, indicative savings, and simple payback.
- Save a planner estimate to the apartment solar project when signed in as an administrator.

### Apartment community workflows

- Register an apartment community or request to join one using a joining code.
- Review resident information and pending join requests, with basic flat-capacity and duplicate-flat checks when approving requests.
- Track a solar project through planned, survey, and installed states, and retain administrator survey notes in the project record.
- Preview and record savings allocations using equal, consumption-based, contribution-based, or hybrid methods.
- Review simulated energy monitoring, resident wallet records, and community proposals and votes.
- Explore administrator and resident dashboards populated with sample community data.

## Technology

- React 18 and TypeScript
- Vite 7
- React Router
- Tailwind CSS
- Recharts
- Lucide React
- Browser `localStorage` for prototype state and session persistence

The Supabase client is listed as a dependency, but the current application does not connect to Supabase or another backend.

## Architecture

SolarShare is a client-rendered single-page application. `project/src/App.tsx` defines the routes and access guards. Page components use a React context store for application state, while `project/src/lib/storage.ts` initializes sample data and persists state and the active session in browser storage. The rooftop planner generates a layout from entered dimensions and passes its selected panel count to the shared calculation module.

```mermaid
flowchart TD
  Browser[Browser] --> App[React application]
  App --> Routes[Routes and access guards]
  Routes --> Planner[Rooftop planner]
  Routes --> Community[Apartment and resident workflows]
  Planner --> Placement[Rectangular panel placement]
  Planner --> Estimates[Shared solar calculator]
  Community --> Store[React context store]
  Store --> BrowserStorage[localStorage]
```

## Requirements

- Node.js 20.19 or later, or Node.js 22.12 or later
- npm

The repository root is an npm workspace. Install dependencies and start the development server from that directory:

```sh
npm install
npm run dev
```

Vite prints the local development URL after startup. The root scripts delegate to the `project` workspace.

## Available commands

Run these commands from the repository root:

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm run typecheck` | Type-check the application TypeScript |
| `npm run lint` | Run ESLint |
| `npm run build` | Create the production bundle in `project/dist` |
| `npm run preview` | Serve the production bundle locally |

There is no automated unit or end-to-end test suite configured at this time.

## Demo access

On a fresh browser profile, the application seeds a sample apartment and accounts:

| Role | Email | Password |
| --- | --- | --- |
| Administrator | `admin@greenresidency.in` | `demo1234` |
| Resident | `priya@example.com` | `demo1234` |

These are public demonstration credentials, not private accounts. State changes are local to the current browser profile. Use the Settings page to reset the demo data.

## Estimation model

The shared calculator uses illustrative defaults of 4.8 peak-sun-hours per day, a 0.8 performance ratio, and an electricity tariff of INR 8 per kWh. Installation cost is calculated from the configured cost per kilowatt. For calculator-only estimates, the default panel footprint is 2.3 m².

The rooftop planner places panels in a row-based grid, observes a 0.5 m roof-edge clearance and a 0.8 m central access aisle, and excludes panels that overlap entered obstacle rectangles. The planner uses the entered panel dimensions and count when calculating its estimate. Its usable-area figure subtracts obstacle footprints and a simplified aisle allowance.

These assumptions are not location-specific forecasts. Generation, savings, emissions, and payback values should be treated as indicative outputs, not guarantees or quotations.

## Project layout

```text
.
├── package.json                 Root npm workspace and convenience scripts
├── package-lock.json            Workspace dependency lockfile
├── README.md
└── project/
    ├── package.json             Vite application dependencies and scripts
    ├── vite.config.ts
    └── src/
        ├── App.tsx              Routes and page access guards
        ├── components/          Shared interface, authentication, and feedback
        ├── layouts/             Application shell and navigation
        ├── lib/                 Types, state, browser storage, and calculations
        └── pages/               Planner, dashboards, and community workflows
```

## Scope and limitations

- The planner is a simplified two-dimensional placement estimate with an isometric visualization. It is not a site survey, structural assessment, construction drawing, or engineering design.
- The layout does not model roof pitch, orientation, tilt, shading, seasonal irradiance, fire and safety requirements, wind loads, structural capacity, wiring, or detailed maintenance access.
- The roof photograph is only a local visual reference. There is no image recognition or server-side upload.
- Monitoring charts and community activity are sample or locally entered data. They are not connected to meters, payment systems, or shared services.
- Application state, account details, passwords, and the session identifier are stored in browser `localStorage`. Authentication and route guards are prototype-only and are not suitable for real accounts or sensitive data.
- Multiple users do not share data across browsers or devices. There is no backend API, database, production authorization model, or server-side validation.

Do not use the estimates as a substitute for a qualified site survey, engineering review, utility assessment, or professional financial analysis.

## Production considerations

Before using this prototype with real communities, replace browser-only persistence and demo authentication with a secure backend and server-enforced authorization. Add validated site and tariff inputs, privacy and retention controls, and automated tests for estimates, layout constraints, and community workflows.
