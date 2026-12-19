import { spawn, spawnSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

const services = [
  { name: 'server', dir: path.join(rootDir, 'server') },
  { name: 'client', dir: path.join(rootDir, 'client') },
]

const children = []
let shuttingDown = false

function stopChild(child) {
  if (!child || child.killed || child.exitCode !== null) {
    return
  }

  if (process.platform === 'win32' && child.pid) {
    spawnSync('taskkill', ['/pid', String(child.pid), '/t', '/f'], {
      stdio: 'ignore',
    })
  } else {
    child.kill('SIGTERM')
  }
}

function shutdown(exitCode = 0) {
  if (shuttingDown) {
    return
  }
  shuttingDown = true

  for (const child of children) {
    stopChild(child)
  }

  setTimeout(() => process.exit(exitCode), 200)
}

function pipeWithPrefix(stream, target, prefix) {
  let buffer = ''

  stream.on('data', (chunk) => {
    buffer += chunk.toString()
    const lines = buffer.split(/\r?\n/)
    buffer = lines.pop() ?? ''

    for (const line of lines) {
      target.write(`[${prefix}] ${line}\n`)
    }
  })

  stream.on('end', () => {
    if (buffer.length > 0) {
      target.write(`[${prefix}] ${buffer}\n`)
    }
  })
}

for (const service of services) {
  const child = spawn('npm run dev', {
    cwd: service.dir,
    shell: true,
    stdio: ['ignore', 'pipe', 'pipe'],
  })

  pipeWithPrefix(child.stdout, process.stdout, service.name)
  pipeWithPrefix(child.stderr, process.stderr, service.name)

  child.on('error', (error) => {
    console.error(`[${service.name}] failed to start: ${error.message}`)
    shutdown(1)
  })

  child.on('exit', (code) => {
    if (!shuttingDown && code !== 0) {
      console.error(`[${service.name}] exited with code ${code ?? 1}`)
      shutdown(code ?? 1)
    }
  })

  children.push(child)
}

process.on('SIGINT', () => shutdown(0))
process.on('SIGTERM', () => shutdown(0))
