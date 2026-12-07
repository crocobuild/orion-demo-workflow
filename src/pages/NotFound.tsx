import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <div className="px-6 py-20 text-center">
      <p className="text-[14px] text-ink-2">That page doesn’t exist in this workspace.</p>
      <Link to="/projects" className="mt-3 inline-block text-[13px] font-medium text-orion">
        Back to Projects
      </Link>
    </div>
  )
}
