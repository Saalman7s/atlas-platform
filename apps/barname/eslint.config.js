// @ts-check
// Source: apps/etebar/eslint.config.js
const nextConfig = require('eslint-config-next');

module.exports = [
  { ignores: ['public/**'] },
  ...nextConfig,
];
