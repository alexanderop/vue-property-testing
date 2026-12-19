import { spawn } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { once } from 'node:events'
import { preview } from 'vite'

const mode = process.argv[2] ?? 'fixed'
if (!['fixed', 'buggy'].includes(mode)) throw new Error('Choose fixed or buggy')
mkdirSync('traces', { recursive: true })
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
try {
  const url = server.resolvedUrls.local[0] + '?bug=lock&mode=' + mode
  const child = spawn(
    'bombadil',
    [
      'browser',
      'test',
      url,
      'bombadil/lock.ts',
      '--headless',
      '--time-limit',
      process.env.BOMBADIL_TIME ?? '8s',
      '--exit-on-violation',
      '--output-path',
      'traces/' + mode + '.bin',
      '--output-path-overwrite',
    ],
    { stdio: 'inherit' },
  )
  const [code] = await once(child, 'exit')
  process.exitCode = code ?? 1
} finally {
  await server.close()
}
