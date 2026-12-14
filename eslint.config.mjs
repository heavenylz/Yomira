import ts from 'typescript-eslint';
export default [
  {
    files: ['**/*.ts', '**/*.tsx'],
    languageOptions: { parser: ts.parser },
    rules: {
      'no-debugger': 'error',
      'no-dupe-keys': 'error',
      'no-unreachable': 'error',
      'no-constant-condition': 'error',
      'no-empty': 'error',
      'no-var': 'error',
      'prefer-const': 'error',
    },
  },
];
