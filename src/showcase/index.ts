import { lumen } from './projects/lumen'
import { kestrel } from './projects/kestrel'
import { fairlane } from './projects/fairlane'
import { soundpost } from './projects/soundpost'
import { meridian } from './projects/meridian'
import { ledgerly } from './projects/ledgerly'
import type { Project } from './types'
import { BRANCHES } from './branches'

export const projects: Project[] = [lumen, kestrel, fairlane, soundpost, meridian, ledgerly]
for (const p of projects) for (const w of p.workflows) if (BRANCHES[`${p.id}/${w.id}`]) w.branches = BRANCHES[`${p.id}/${w.id}`]
export const projectById = (id?: string) => projects.find((p) => p.id === id)
