# Orion replica + Gravity

A local replica of the Orion trial workspace (app.runorion.com) with **Gravity**, an in-app education layer, on top.
All data is fictional and hard-coded from the four Orion demo companies. There is no backend.

```
npm install
npm run dev      # http://localhost:5174
npm run build
```

## Deploy on Vercel
Import this repo in Vercel; no settings needed. `vercel.json` sets the Vite build (`npm run build` → `dist`) and rewrites every path to `index.html`, so deep links such as `/s/kestrel/pacing` load on refresh.

## What's replicated
- **Projects**, **Project home** (Ask box, suggestion chips, content, Quick Actions, Recent Chats/Workflows, Chat History drawer)
- **Dashboards**: one per company, all tabs, KPIs, charts, filters (date range trims series; segment filters focus a series), Controlled badge, Run, Ask Orion panel, More menu
- **Reports**: 5-slide decks with slide rail and arrow-key navigation (`?slide_index=`)
- **Chats**: scripted playback of Orion's agent steps → answer → chart → "What should we do next?" → pinned metric
- **Workflow canvas** (`/p/<co>/workflows/<id>`): Trigger → Analysis → Output nodes, Summary, schedule options, run history and run details, version History, Run Now (animated, cell by cell), "Ask Orion to add" Report/Export/Decision steps, zoom, Open in Chat
- **Analysis notebook**: data sources with their SQL (and the Looker explore), "Show technical details" code cells, and "View Notebook" beside the dashboard. Tenwick's 12 sources and 36 cell titles are captured from the real trial; other cell bodies are representative
- **Metrics**, **Workflows**, **Context** wiki (governed definitions + operating notes), **Lineage** graph (click a KPI to trace it), **Admin**, ⌘K search

## Gravity (toggle top-right, "Gravity on")
1. **Metric "why" tooltips**: ⓘ on every KPI: meaning, governed formula, source table, common misread.
2. **Story hotspots**: pulsing chips on the chart where the story turns; open for what happened plus "Ask Orion about this".
3. **First-visit tours**: per screen type; replay from "Help · replay tours" in the sidebar.
4. **Trap detectors**: misleading chart views (last-touch, platform conversions, INC-2291, legacy active users, line-level OTIF, weekly table, 30-day DSO, entity averages, booked opex) fire a nudge with a one-click governed fix.
5. **Workflow insights**: a "named daily, scheduled never" callout (every demo workflow is manual-only), and Gravity notes on key notebook cells (e.g. why Tenwick's 29.4h tile ≠ the 27h metric)
6. **Insights progress**: per company, stories opened plus traps caught.

State lives in localStorage (`gravity-orion-v1`).

## Where things live
- `src/data/companies/*.ts`: one file per company (dashboard, report, chats, metrics, context, lineage, hotspots, traps)
- `src/components/charts/ChartRenderer.tsx`: every chart type
- `src/gravity/`: the education layer
