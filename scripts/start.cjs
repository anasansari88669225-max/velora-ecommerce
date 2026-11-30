const path = require('node:path')
const { loadEnvConfig } = require('@next/env')

const projectRoot = process.cwd()
loadEnvConfig(projectRoot)
require(path.join(projectRoot, '.next', 'standalone', 'server.js'))
