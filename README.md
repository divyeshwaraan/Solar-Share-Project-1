# SolarShare

SolarShare is a browser-based prototype for planning and managing shared rooftop solar in apartment communities. It combines preliminary rooftop estimates with resident participation, proposed energy allocation, capital planning, maintenance tracking, monitoring, and community voting.

SolarShare is intended for demonstration and exploration. It does not provide engineering advice, utility settlement, payments, or shared production services. Application data is stored in the current browser profile.

## Capabilities

### Rooftop planning

- Configure roof and panel dimensions, spacing, wattage, installation cost, and roof obstacles.
- Preview a simplified panel layout and estimate capacity, energy generation, installation cost, savings, and payback.
- Save a planner estimate to the apartment solar project as an administrator.
- Select a roof photograph as a local visual reference. The image is not uploaded or analyzed.

### Community planning and administration

- Register an apartment community or request to join using its joining code.
- Review resident details and requests, with duplicate-flat and flat-capacity checks during approval.
- Track project status and retain site-survey notes.
- Plan common-area and individual-flat solar accounts separately.
- Estimate individual solar shares from eligible residents' monthly consumption.
- Record separate, fixed capital contribution shares, association funding sources, pledges, and amounts received.
- Record external approval references without representing that SolarShare verifies regulatory approval.
- Schedule maintenance, receive resident repair requests, and track service history.
- Preview and record savings allocations using equal, consumption-based, contribution-based, or hybrid methods.
- Review simulated monitoring, resident wallet activity, proposals, and votes.

## Technology and architecture

- React 18 and TypeScript
- Vite 7 and React Router
- Tailwind CSS
- Recharts and Lucide React
- Browser `localStorage` for prototype state and session persistence

The app is a client-rendered single-page application. `project/src/App.tsx` defines routes and access guards. Pages read and update application state through a React context store. `project/src/lib/storage.ts` seeds demo state and persists it to browser storage. Shared energy estimates live in `project/src/lib/calculator.ts`; community account and funding calculations are in `project/src/lib/solarPlanning.ts`.

The Supabase client is present as a dependency, but the application does not connect to Supabase or another backend.

```mermaid
flowchart TD
  Browser[Browser] --> App[React application]
  App --> Routes[Routes and access guards]
  Routes --> Planner[Rooftop planner]
  Routes --> Community[Community and admin workflows]
  Planner --> Layout[Panel layout estimate]
  Planner --> Calculator[Shared solar calculator]
  Community --> Store[React context store]
  Store --> Storage[Browser localStorage]
```

## Requirements

- Node.js 20.19 or later, or Node.js 22.12 or later
- npm

Install dependencies and start the development server from the repository root:

```sh
npm install
npm run dev
```

Vite prints the local development URL after startup. In the default configuration it is usually `http://localhost:5173/`.

## Commands

Run commands from the repository root:

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm run typecheck` | Type-check application TypeScript |
| `npm run lint` | Run ESLint |
| `npm run build` | Create a production bundle in `project/dist` |
| `npm run preview` | Serve the production bundle locally |

The project does not currently have an automated unit or end-to-end test suite.

## Demo data

On first load, SolarShare creates a sample apartment community, administrator and resident accounts, a pending join request, solar project, allocation history, maintenance records, proposals, and wallet activity. The sign-in screen provides the prototype's demo access flow. Do not use demo accounts or browser-stored passwords for real users.

The demo solar project models a 30 kW array using 50 panels at 600 W each. Its planning assumptions produce approximately 3,600 kWh of estimated generation per month. The illustrative installation budget is INR 1,500,000, divided into separately tracked common-area and individual-flat accounts. These are example records and can be reset from Settings.

## Estimation assumptions

The shared calculator uses five peak-sun-hours per day, a performance ratio of 0.8, and an illustrative tariff of INR 8 per kWh. The resulting planning estimate is four kWh per installed kW per day, or about 120 kWh per kW over a 30-day month. Installation cost is estimated from the configured cost per kilowatt. The calculator's default panel footprint is 2.3 m².

The rooftop planner uses a row-based grid, a 0.5 m roof-edge clearance, a 0.8 m central access aisle, and entered obstacle rectangles. It does not model roof pitch, orientation, tilt, shading, seasonal irradiance, structural capacity, fire and safety requirements, wind loads, wiring, or detailed maintenance access. The layout and savings are indicative estimates, not a site survey, engineering design, quotation, forecast, or guarantee.

## Project layout

```text
.
├── package.json                 Root npm workspace and convenience scripts
├── package-lock.json            Workspace dependency lockfile
├── README.md
└── project/
    ├── package.json             Vite application scripts and dependencies
    ├── vite.config.ts
    └── src/
        ├── App.tsx              Routes and page access guards
        ├── components/          Shared interface and feedback components
        ├── layouts/             Application shell and navigation
        ├── lib/                 Types, state, storage, and calculations
        └── pages/               Planner, dashboards, and community workflows
```

## Scope and production considerations

- Energy allocation and financial amounts are local planning records. They do not transfer electricity, settle utility bills, or move money.
- Individual-flat generation allocation and bill credits depend on applicable utility and regulatory approvals, metering, and settlement arrangements. Consult the relevant utility, qualified professionals, and local authorities before acting on a plan.
- Monitoring and community activity are sample or locally entered data, not meter readings or shared services.
- Account details, passwords, application state, and the session identifier are stored in browser `localStorage`. Authentication and access guards are prototype-only and are not suitable for real accounts or sensitive data.
- Users do not share changes across browsers or devices. There is no production backend, database, server-enforced authorization, or server-side validation.

Before production use, replace browser-only persistence and demo authentication with a secure backend. Add server-enforced access control, validated site and tariff inputs, privacy and retention controls, and automated tests for calculations, layout constraints, and community workflows.
