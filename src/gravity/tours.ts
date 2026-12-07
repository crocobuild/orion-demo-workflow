import type { TourStep } from './Gravity'

export const TOURS: Record<string, TourStep[]> = {
  projects: [
    { title: 'Welcome to your Orion trial', body: 'Orion is an AI analyst that sits on your warehouse. This trial has four fictional companies, each with a real business story hidden in its data. Gravity will point out what matters as you explore.' },
    { target: 'project-cards', title: 'Four companies, four stories', body: 'Marketing, product, operations and finance. Each project has a dashboard, a slide report, governed metrics and scripted chats. Start with any one.' },
    { target: 'gravity-toggle', title: 'Gravity is your guide', body: 'Purple dots and ⓘ icons are Gravity. Turn it off any time to see plain Orion.' },
    { target: 'nav-context', title: 'Context is the rulebook', body: 'Every number follows a written definition in Context. When two numbers disagree, that is where the answer lives.' },
  ],
  home: [
    { target: 'ask', title: 'Ask in plain English', body: 'Orion writes the SQL, runs it on the warehouse and shows its working. Try one of the suggestions below the box.' },
    { target: 'content', title: 'Published content', body: 'Dashboards refresh on a schedule. Reports are point-in-time slide decks for a meeting.' },
    { target: 'rail', title: 'Metrics, chats and workflows', body: 'Metrics are reusable governed numbers. Workflows keep dashboards fresh. Recent chats pick up where you left off.' },
  ],
  dashboard: [
    { target: 'tabs', title: 'A dashboard tells one story', body: 'Each tab answers one question. Read the KPI row first, then the one-line insight under each card.' },
    { target: 'kpis', title: 'Hover the ⓘ on any number', body: 'Gravity explains what it means, how it is computed, which table it comes from and how people usually misread it.' },
    { target: 'hotspot', title: 'Story moments', body: 'Pulsing chips mark the event that changed the numbers. Open one to see what happened and ask Orion about it.' },
    { target: 'progress', title: 'Find what the data is hiding', body: 'Each company has story moments and traps. Some charts let you switch to a misleading view: Gravity will catch you.' },
    { target: 'more', title: 'See where numbers come from', body: 'More → Lineage traces every KPI back to the warehouse tables and SQL that produced it.' },
  ],
  metrics: [
    { target: 'metric-grid', title: 'Governed metrics', body: 'Every metric has one written definition, including its window and exclusions. "Orion Suggested" means Orion drafted it from your Context pages.' },
    { title: 'Why a metric and a tile can differ', body: 'A metric is cached when it last ran. A dashboard tile is computed in its own run. Different windows give different numbers, so check freshness first.' },
  ],
  context: [
    { title: 'Context powers everything', body: 'These pages are what Orion reads before it answers. Definitions, policies, incidents and owners. Better context gives better answers.' },
    { target: 'context-tree', title: 'One page per company', body: 'Look for the "Recent decisions and notes" section: that is where the story behind each dashboard is written down.' },
  ],
  workflow: [
    { target: 'wf-canvas', title: 'A workflow is a recipe that re-runs', body: 'Each box is a step. Orion runs them top to bottom: a trigger starts it, a notebook re-computes the numbers, and an output republishes the dashboard.' },
    { target: 'wf-trigger', title: 'The trigger decides when', body: 'Manual only means nothing happens until someone presses Run Now. A schedule makes the dashboard refresh on its own.' },
    { target: 'wf-analysis', title: 'The notebook does the maths', body: 'Click it to see every SQL query Orion sends to the warehouse and every line of Python it runs afterwards. Nothing is hidden.' },
    { target: 'wf-output', title: 'The output is what people see', body: 'Each run republishes the dashboard. Its title, style and context pages are set here.' },
    { target: 'wf-run', title: 'Try it', body: 'Press Run Now and watch each step light up as it runs.' },
  ],
  lineage: [
    { title: 'Lineage: from warehouse to tile', body: 'Read left to right: BigQuery, the SQL Orion wrote, the tables it produced, notebook steps, outputs, and finally the KPIs you see.' },
    { target: 'lineage-kpis', title: 'Click any KPI', body: 'The path back to its source tables lights up. Use this when someone asks "where does this number come from?"' },
  ],
  recipes: [
    { target: 'recipes', title: 'Start from a finished result', body: 'Each recipe shows what your clients would actually receive. Run one on sample data first: no setup, no credentials.' },
  ],
  'builder-canvas': [
    { target: 'bc-chat', title: 'Orion drafts, the canvas fills', body: 'Answer four questions and watch each step appear on the canvas. You can type your own answers too.' },
    { target: 'bc-palette', title: 'Or drag blocks in', body: 'Prefer building by hand? Drag a block onto a line between steps, or click + on any line.' },
    { target: 'bc-coach', title: 'Gravity shows what’s left', body: 'One next step at a time, plus a checklist of what the workflow needs before it can run on its own.' },
    { target: 'bc-run', title: 'Test before you schedule', body: 'Run Now does a test run. The first run goes only to you.' },
  ],
  'builder-canvas-lite': [
    { target: 'bc-chat', title: 'Just answer Orion', body: 'Four questions in plain words. Orion builds the workflow for you on the canvas.' },
    { target: 'bc-coach', title: 'Follow the purple card', body: 'It always shows the next thing to do, and hides the technical parts you don’t need.' },
  ],
}
