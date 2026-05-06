// Custom dev launcher that removes ELECTRON_RUN_AS_NODE from env.
// VS Code sets this to "1" which makes Electron behave as plain Node.js.
// Electron's C++ check uses HasEnvironmentVariable() — truthy for any value
// including empty string — so cross-env ELECTRON_RUN_AS_NODE= doesn't help.
// We must delete the key entirely, then spawn electron-vite's JS directly
// (not via .cmd wrapper, which breaks with Cyrillic paths).
const { spawn } = require('child_process')
const path = require('path')

const env = { ...process.env }
delete env.ELECTRON_RUN_AS_NODE

const eviteScript = path.join(__dirname, '..', 'node_modules', 'electron-vite', 'bin', 'electron-vite.js')

const child = spawn(process.execPath, [eviteScript, 'dev'], { stdio: 'inherit', env })
child.on('exit', (code) => process.exit(code ?? 0))
