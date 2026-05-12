## 1. Dependencies and configuration

- [ ] 1.1 Install `@grafana/faro-web-sdk` and `@grafana/faro-react` in frontend-v2
- [ ] 1.2 Add Alloy port mapping `12346:12346` to docker-compose.yml for Faro receiver
- [ ] 1.3 Set `VITE_FARO_COLLECTOR_URL=http://alloy:12346/collect` in Docker Compose frontend environment
- [ ] 1.4 Create `frontend-v2/src/observability/faro.config.ts` with Faro configuration reading `VITE_FARO_COLLECTOR_URL` and `VITE_FARO_ENABLED` from env

## 2. Alloy Faro receiver

- [ ] 2.1 Add `faro.receiver` component to `observability/alloy/config.alloy` listening on `0.0.0.0:12346` at `/collect`
- [ ] 2.2 Route Faro logs (`output.logs`) to existing `loki.write.local` with log kind and app name labels
- [ ] 2.3 Add CORS configuration to `faro.receiver` allowing the frontend origin (`http://localhost:5173`)

## 3. Frontend Faro initialization

- [ ] 3.1 Initialize Faro in `main.tsx` before `createRoot().render()`, importing config from `faro.config.ts`
- [ ] 3.2 Wrap app root in `<FaroProvider>` from `@grafana/faro-react` for React error boundary integration
- [ ] 3.3 Gate Faro initialization behind `VITE_FARO_ENABLED !== 'false'`
- [ ] 3.4 Configure collector URL from `import.meta.env.VITE_FARO_COLLECTOR_URL` with `http://localhost:12346/collect` as default
- [ ] 3.5 Verify instrumentations enabled: errors, web-vitals, console, session, performance (NOT clicks/keyboard)

## 4. Validation

- [ ] 4.1 Start full Docker stack (`docker compose up --build -d`) and verify Alloy Faro receiver is reachable on port 12346
- [ ] 4.2 Load frontend in browser and verify Faro telemetry appears in Loki (check for `nycmetrostay-frontend` logs)
- [ ] 4.3 Verify Web Vitals measurements appear in Loki as structured logs (check for `kind=measurement` events)
- [ ] 4.4 Verify silent degradation: stop Alloy, reload frontend — no crash, no user-visible error, single console warning only
- [ ] 4.5 Verify existing `/api/telemetry` path still works: perform an apartment save, confirm telemetry event reaches backend logs
- [ ] 4.6 Run `typescript-test` skill to verify no TypeScript or build errors
- [ ] 4.7 Run `typescript-biome` skill to verify no linting issues

## 5. Playwright E2E gating

- [ ] 5.1 Set `VITE_FARO_ENABLED=false` in Playwright config to suppress Faro initialization during E2E tests

## 6. Documentation

- [ ] 6.1 Update `docs/architecture/observability-stack.md` to include Faro in the architecture diagram and service table
