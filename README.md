# Smart Home / IoT Control Dashboard

A dashboard for viewing and controlling home devices and setting up automations.
Data comes from a simulated event stream; real devices and MQTT brokers are out of scope.

## Run it

```bash
npm install
npm run dev
```

## Checks

```bash
npm run lint
npm test
npm run build
```

## Stack

React, TypeScript, Vite, Tailwind CSS, React Router, Zustand, Recharts, TanStack Virtual, Vitest.

## Progress

- [x] App shell, routing, responsive layout, dark/light mode
- [x] Mock event stream
- [x] Room-based device grid with online/offline states
- [x] Thermostat dial, color picker, dimmer, schedule editor (schedules are saved but do not run yet)
- [x] Optimistic updates with rollback
- [ ] Energy analytics and anomaly highlighting
- [ ] Automation builder and dry-run simulator
- [x] Toasts and notification center
- [ ] Virtualized event log (10,000+ rows)
- [ ] Demo video
