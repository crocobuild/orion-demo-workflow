import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppLayout } from './components/Shell'
import Projects from './pages/Projects'
import ProjectHome from './pages/ProjectHome'
import Dashboard from './pages/Dashboard'
import Report from './pages/Report'
import Chat from './pages/Chat'
import Lineage from './pages/Lineage'
import WorkflowCanvas from './pages/WorkflowCanvas'
import { Admin, ContextWiki, Metrics, Workflows } from './pages/Simple'
import Welcome from './pages/Welcome'
import Recipes from './pages/Recipes'
import SampleRun from './pages/SampleRun'
import Builder from './pages/Builder'
import NewWorkflow from './pages/NewWorkflow'
import ShowcaseProject from './pages/ShowcaseProject'
import ShowcaseCanvas from './pages/ShowcaseCanvas'
import ShowcaseOverview from './pages/ShowcaseOverview'
import ShowcaseMetrics from './pages/ShowcaseMetrics'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="projects" element={<Projects />} />
          <Route path="p/:co" element={<ProjectHome />} />
          <Route path="p/:co/metrics" element={<Metrics />} />
          <Route path="p/:co/workflows" element={<Workflows />} />
          <Route path="p/:co/workflows/new" element={<Recipes />} />
          <Route path="p/:co/workflows/new/:recipe/sample" element={<SampleRun />} />
          <Route path="p/:co/workflows/new/:recipe/build" element={<Builder />} />
          <Route path="p/:co/workflows/:wf" element={<WorkflowCanvas />} />
          <Route path="p/:co/c/:chat" element={<Chat />} />
          <Route path="workflows/new" element={<NewWorkflow />} />
          <Route path="s/:proj" element={<ShowcaseProject />} />
          <Route path="s/:proj/metrics" element={<ShowcaseMetrics />} />
          <Route path="s/:proj/:wf" element={<ShowcaseCanvas />} />
          <Route path="s/:proj/:wf/overview" element={<ShowcaseOverview />} />
          <Route path="context" element={<ContextWiki />} />
          <Route path="context/:page" element={<ContextWiki />} />
          <Route path="admin" element={<Admin />} />
        </Route>
        <Route path="welcome" element={<Welcome />} />
        <Route path="p/:co/dash" element={<Dashboard />} />
        <Route path="p/:co/report" element={<Report />} />
        <Route path="p/:co/lineage" element={<Lineage />} />
        <Route path="*" element={<Navigate to="/projects" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
