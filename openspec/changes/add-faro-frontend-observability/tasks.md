## 1. Dependencies and configuration

- [x] 1.1 Install `@grafana/faro-web-sdk` and `@grafana/faro-react` in frontend-v2
- [x] 1.2 Add Alloy port mapping `12346:12346` to docker-compose.yml for Faro receiver
- [x] 1.3 Set `VITE_FARO_COLLECTOR_URL=http://alloy:12346/collect` in Docker Compose frontend environment
- [x] 1.4 Create `frontend-v2/src/observability/faro.config.ts` with Faro configuration reading `VITE_FARO_COLLECTOR_URL` and `VITE_FARO_ENABLED` from env

## 2. Alloy Faro receiver

- [x] 2.1 Add `faro.receiver` component to `observability/alloy/config.alloy` listening on `0.0.0.0:12346` at `/collect`
- [x] 2.2 Route Faro logs (`output.logs`) to existing `loki.write.local` with log kind and app name labels
- [x] 2.3 Add CORS configuration to `faro.receiver` allowing the frontend origin (`http://localhost:5173`)

## 3. Frontend Faro initialization

- [x] 3.1 Initialize Faro in `main.tsx` before `createRoot().render()`, importing config from `faro.config.ts`
- [x] 3.2 React error boundary integration via `new ReactIntegration()` in instrumentations (Faro v2.6 pattern — no FaroProvider wrapper needed)
- [x] 3.3 Gate Faro initialization behind `VITE_FARO_ENABLED !== 'false'`
- [x] 3.4 Configure collector URL from `import.meta.env.VITE_FARO_COLLECTOR_URL` with `http://localhost:12346/collect` as default
- [x] 3.5 Verify instrumentations enabled: errors, web-vitals, console, session, performance (NOT clicks/keyboard)

## 4. Validation

- [x] 4.1 Start full Docker stack (`docker compose up --build -d`) and verify Alloy Faro receiver is reachable on port 12346
- [x] 4.2 Load frontend in browser and verify Faro telemetry appears in Loki (check for `nycmetrostay-frontend` logs)
- [x] 4.3 Verify Web Vitals measurements appear in Loki as structured logs (check for `kind=measurement` events)
- [x] 4.4 Verify silent degradation: stop Alloy, reload frontend — no crash, no user-visible error, single console warning only
- [x] 4.5 Verify existing `/api/telemetry` path still works: perform an apartment save, confirm telemetry event reaches backend logs
- [x] 4.6 Run `typescript-test` skill to verify no TypeScript or build errors
- [x] 4.7 Run `typescript-biome` skill to verify no linting issues

## 5. Playwright E2E gating

- [x] 5.1 Set `VITE_FARO_ENABLED=false` in Playwright config to suppress Faro initialization during E2E tests

## 6. Documentation

- [x] 6.1 Update `docs/architecture/observability-stack.md` to include Faro in the architecture diagram and service table
