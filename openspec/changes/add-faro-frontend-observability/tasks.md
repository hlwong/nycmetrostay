## 1. Dependencies and configuration

- [ ] 1.1 Install `@grafana/faro-web-sdk` and `@grafana/faro-react` in frontend-v2
- [ ] 1.2 Add Alloy port mapping `12346:12346` to docker-compose.yml for Faro receiver
- [ ] 1.3 Create `frontend-v2/src/observability/faro.config.ts` with Faro configuration (instrumentations, collector URL, app metadata)

## 2. Alloy Faro receiver

- [ ] 2.1 Add `faro.receiver` component to `observability/alloy/config.alloy` listening on `0.0.0.0:12346` at `/collect`
- [ ] 2.2 Add `prometheus.remote_write` component targeting `http://prometheus:9090/api/v1/write`
- [ ] 2.3 Route Faro logs (`output.logs`) to existing `loki.write.local` with log kind labels
- [ ] 2.4 Route Faro metrics (`output.metrics`) to `prometheus.remote_write` component
- [ ] 2.5 Add CORS configuration to `faro.receiver` allowing the frontend origin

## 3. Frontend Faro initialization

- [ ] 3.1 Initialize Faro in `main.tsx` before `createRoot().render()`, importing config from `faro.config.ts`
- [ ] 3.2 Wrap app root in `<FaroProvider>` from `@grafana/faro-react` for React error boundary integration
- [ ] 3.3 Configure collector URL mode detection: `http://alloy:12346/collect` in Docker, `http://localhost:12346/collect` in direct Vite
- [ ] 3.4 Verify instrumentations enabled: errors, web-vitals, console, session, performance (NOT clicks/keyboard)

## 4. Validation

- [ ] 4.1 Start full Docker stack (`docker compose up --build -d`) and verify Alloy Faro receiver is reachable on port 12346
- [ ] 4.2 Load frontend in browser and verify Faro telemetry appears in Loki (check for `nycmetrostay-frontend` logs)
- [ ] 4.3 Verify Web Vitals metrics appear in Prometheus (check `faro_*` or `web_vitals_*` metric families)
- [ ] 4.4 Verify silent degradation: stop Alloy, reload frontend — no crash, no user-visible error, single console warning only
- [ ] 4.5 Verify existing `/api/telemetry` path still works: perform an apartment save, confirm telemetry event reaches backend logs
- [ ] 4.6 Run `typescript-test` skill to verify no TypeScript or build errors
- [ ] 4.7 Run `typescript-biome` skill to verify no linting issues

## 5. Documentation

- [ ] 5.1 Update `docs/architecture/observability-stack.md` to include Faro in the architecture diagram and service table
- [ ] 5.2 Add a brief note in `observability/alloy/README` about the Faro receiver configuration (if no README exists, consider whether one is needed)
