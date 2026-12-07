import { Navigate, useSearchParams } from 'react-router-dom'
import { useGravity } from '../gravity/store'
import { recipeById } from '../gravity/recipes'

/* Every "build my own" entry point lands on the canvas build mode of the client-workflow
   project that matches the user's role, with the recipe passed through as a brief. */
const ROLE_PROJECT = { agency: 'kestrel', platform: 'lumen', fintech: 'ledgerly', saas: 'fairlane' } as const

export default function NewWorkflow() {
  const g = useGravity()
  const [sp] = useSearchParams()
  const proj = ROLE_PROJECT[g.role ?? 'agency']
  const r = recipeById(sp.get('recipe') ?? undefined)
  const q = r ? `${r.title}: ${r.outcome} ${r.when}. Alert if ${r.rule}.` : ''
  return <Navigate to={`/s/${proj}/new${q ? `?q=${encodeURIComponent(q)}` : ''}`} replace />
}
