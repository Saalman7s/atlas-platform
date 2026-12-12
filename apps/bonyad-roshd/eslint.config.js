// @ts-check
const nextConfig = require('eslint-config-next')

module.exports = [
  { ignores: ['public/**', '.next/**'] },
  ...nextConfig,
]
