// @ts-check
const nextConfig = require('eslint-config-next');

module.exports = [
  ...nextConfig,
  {
    rules: {
      // React Compiler rules that fire on Metronic template files — downgrade to warn
      'react-hooks/set-state-in-effect': 'warn',
      'react-hooks/incompatible-library': 'warn',
      'react-hooks/static-components': 'warn',
      'react-hooks/purity': 'warn',
      // Minor JSX text escaping issues in template files
      'react/no-unescaped-entities': 'warn',
    },
  },
];
