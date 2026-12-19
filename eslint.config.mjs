import eslint from '@eslint/js';
import boundaries from 'eslint-plugin-boundaries';
import tseslint from 'typescript-eslint';

const layers = (...types) => ({ element: { type: types } });
const allow = (from, ...to) => ({ from: { element: { type: from } }, allow: { to: layers(...to) } });

const typeSelector = ['TSInterfaceDeclaration', 'TSTypeAliasDeclaration']
  .map((type) => `Program > ${type}, Program > ExportNamedDeclaration > ${type}`)
  .join(', ');
const TYPES_APART = { selector: typeSelector, message: 'Put types in a .types.ts file, or in the port they belong to.' };
const FUNCTIONS_APART = {
  selector:
    'Program:has(ClassDeclaration) > FunctionDeclaration, Program:has(ClassDeclaration) > ExportNamedDeclaration > FunctionDeclaration',
  message: 'Put functions in their own file, not next to a class.',
};

export default tseslint.config(
  { ignores: ['dist/**', 'node_modules/**'] },
  {
    files: ['src/**/*.ts', 'api/**/*.ts'],
    extends: [eslint.configs.recommended, ...tseslint.configs.recommended],
    plugins: { boundaries },
    settings: {
      'import/resolver': { typescript: { alwaysTryTypes: true, project: './tsconfig.json' } },
      'boundaries/elements': [
        ...['domain', 'application', 'infrastructure'].map((layer) => ({ type: layer, pattern: `src/${layer}/**` })),
      ],
      'boundaries/files': [
        { category: 'entry-point', pattern: ['api/*.ts', 'src/server.ts'] },
        { category: 'composition-root', pattern: 'src/composition-root.ts' },
      ],
    },
    rules: {
      'boundaries/dependencies': [
        'error',
        {
          default: 'disallow',
          checkAllOrigins: false,
          policies: [
            {
              from: { file: { categories: 'entry-point' } },
              allow: { to: [{ file: { categories: 'composition-root' } }, layers('infrastructure', 'application')] },
            },
            {
              from: { file: { categories: 'composition-root' } },
              allow: { to: layers('infrastructure', 'application', 'domain') },
            },
            allow('infrastructure', 'infrastructure', 'application', 'domain'),
            allow('application', 'application', 'domain'),
            allow('domain', 'domain'),
          ],
        },
      ],
    },
  },
  {
    files: ['src/domain/**/*.ts', 'src/application/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: [{ regex: '^[^.]', message: 'Domain and application only import their own files. Add a port instead.' }] },
      ],
      'no-restricted-globals': ['error', { name: 'process', message: 'Read the environment in the composition root.' }],
    },
  },
  {
    files: ['src/**/*.ts'],
    rules: {
      'max-lines': ['error', { max: 400, skipBlankLines: true, skipComments: true }],
      'no-restricted-syntax': ['error', FUNCTIONS_APART, TYPES_APART],
    },
  },
  {
    files: ['src/**/*.types.ts', 'src/**/*.port.ts'],
    rules: { 'no-restricted-syntax': ['error', FUNCTIONS_APART] },
  },
  {
    files: ['src/**/*.ts'],
    ignores: ['src/**/*.errors.ts'],
    rules: { 'max-classes-per-file': ['error', 1] },
  }
);
