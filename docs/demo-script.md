# Demo video script (about 3 minutes)

## Before recording

- Run `npm run dev` and open http://localhost:5173.
- Start in dark mode (the sun or moon icon button in the top bar switches it), use a full-size window, and close other tabs.
- The fonts load from the internet, so record with a connection.
- Delete old rules on the Automations page.
- Commands fail about 1 time in 10 on purpose. If one fails by surprise, say so: it shows the rollback.

## 1. Devices (0:00 – 0:45)

**Do:** Show the rooms. Point at the offline camera. Open **More** on the ceiling light and drag brightness and colour. Open **More** on a thermostat and turn the dial.

**Say:** "This is a smart home dashboard built with React, TypeScript and Zustand. Devices are grouped by room, and a mock event stream updates them live, including going offline. Each device type has its own controls."

## 2. Optimistic updates (0:45 – 1:05)

**Do:** Tick **Force command failures** in the top bar. Press **Turn off** on a light and wait for it to flip back. Untick the box.

**Say:** "The screen updates immediately, before the device confirms. If the command fails, the change is undone and I get a notification."

## 3. Energy (1:05 – 1:40)

**Do:** Open **Energy**. Show the live chart, then **Last 30 days**, hover a red bar, scroll to usage by device.

**Say:** "Live power updates every second. The history is simulated data. Red bars are surges: each hour is compared with the usual level for that hour of day, so normal evening peaks are not flagged."

## 4. Automations (1:40 – 2:30)

**Do:** Create **Night cooling**: thermostat temperature above 23, time window 22:00 to 06:00, then set it to 21. In **Dry run**, set the time to 23:00 and the temperature to 25.

**Say:** "Rules have conditions, time windows and actions. The dry run shows what would fire, and why, without touching any device."

**Do:** Create a second rule with no time window: if the ceiling light is on, turn off the bedside lamp. Make sure both lights are on first. Show the notification.

**Say:** "Saved rules also run on their own while the app is open."

## 5. Event log and wrap-up (2:30 – 3:00)

**Do:** Open **Event log**. Scroll quickly, filter by **Error**, search "thermostat", press **Pause live**. Click the sun icon to switch to light mode. Then narrow the window to phone width, tap the menu button at the top left and open **Energy** from the slide-out menu.

**Say:** "The log holds over 12,000 events and stays smooth because only the visible rows are drawn. The app works in light and dark mode, and on phones the navigation becomes a slide-out menu. Thanks for watching."
