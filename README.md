# Smart Home / IoT Control Dashboard

A dashboard for viewing and controlling home devices, tracking energy use, and setting up automations.
All data comes from a simulated event stream. Real devices and MQTT brokers are out of scope.

Demo video: _add the Loom or MP4 link here_

## Run it

```bash
npm install
npm run dev
```

Then open http://localhost:5173.

```bash
npm run lint    # oxlint
npm test        # Vitest
npm run build   # type-check and production build
```

## What it does

**Devices**
- Devices grouped by room (lights, thermostats, locks, cameras) with online and offline states.
- A mock event stream updates them live: temperature, power draw, and devices going offline and back.
- Custom controls: a radial thermostat dial (drag or use the arrow keys), dimmer slider, colour picker, and a schedule editor.
- Optimistic updates: the screen changes straight away, and the change is undone with a notification if the mock command fails. Tick **Force command failures** in the sidebar to see this.

**Energy**
- A live power chart fed by the same stream.
- A history chart with 24 hours, 7 days, 30 days or a custom date range, plus per-device usage.
- Surge highlighting: surges show as red bars with a list underneath.

**Automations**
- A rule builder: IF all or any of several conditions, an optional time window (including windows past midnight), THEN one or more actions.
- A dry run: pick a day and time, type pretend readings, and see which rules would fire and what each action would change. Nothing is sent to any device. It also warns when two rules disagree.
- Saved rules and device schedules run while the app is open. A rule acts when it becomes true, so you can still change a device by hand afterwards.

**Everything else**
- Toasts and a notification centre with an unread count.
- A filterable event log built to stay smooth with 10,000+ rows (it ships with 12,000 and grows as events arrive).
- Responsive layout and dark and light mode.

## How it works

- **State** lives in small Zustand stores. Each device store keeps the last confirmed state and a list of pending commands. The screen shows confirmed state with pending commands applied on top, so undoing a failed command just means dropping its pending entry. This stays correct when several commands overlap.
- **The mock stream** is a pure function that picks the next event from a random source, so tests can control it. A timer feeds events into the stores.
- **Surge detection** uses the median and the median absolute deviation, which a single big spike cannot distort. Hourly values are compared with the usual level for the same hour of the day, so normal evening peaks are not flagged. The 30-day history is generated from a seed, so it is the same every time.
- **The event log** draws only the visible rows with TanStack Virtual. Filtering runs in one pass over the log on a deferred copy of the filters, so typing stays responsive. "Pause live" freezes a snapshot.
- **The Energy page loads on demand**, because the chart library is the largest part of the app.
- **Accessibility:** the dial is a real slider, chart summaries are available as text, toggle buttons use `aria-pressed`, and the event log uses table roles.

## Project layout

```text
src/
  api/          mock command API with delay and random failures
  app/          app shell, routes, layout
  data/         rooms and starting devices
  features/     devices, controls, schedules, energy, automations, events, notifications
  stores/       Zustand stores (devices, energy, rules, schedules, event log, notifications, theme)
  stream/       mock event stream
  types/        shared types
docs/
  demo-script.md   outline for the demo video
```

## Limits

- Data is simulated, including the 30-day energy history and the older event log rows.
- Rules and schedules only run while the app is open in a browser tab. Rules, schedules and the theme are saved in the browser's local storage; devices and the event log start fresh on each load.
- A command that fails because a device is offline is not retried.
- The live chart does not mark surges. The simulated stream never produces one.

## Stack

React 19, TypeScript, Vite, Tailwind CSS, React Router, Zustand, Recharts, TanStack Virtual, Vitest and Testing Library.
