const fs = require('node:fs')
const path = require('node:path')

const root = process.cwd()
const standalone = path.join(root, '.next', 'standalone')
fs.cpSync(path.join(root, '.next', 'static'), path.join(standalone, '.next', 'static'), {
  recursive: true,
})
fs.cpSync(path.join(root, 'public'), path.join(standalone, 'public'), { recursive: true })

for (const name of ['.env', '.env.local', '.env.production', '.env.production.local']) {
  fs.rmSync(path.join(standalone, name), { force: true })
}
