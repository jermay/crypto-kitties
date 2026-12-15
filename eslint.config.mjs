// ESLint 10 flat config (#103). Replaces the old airbnb setup with the recommended rule sets,
// plus the airbnb style and best-practice rules this code already follows.
import js from '@eslint/js';
import stylistic from '@stylistic/eslint-plugin';
import importPlugin from 'eslint-plugin-import';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import react from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';

const truffleGlobals = {
  artifacts: 'readonly',
  contract: 'readonly',
  web3: 'readonly',
};

export default [
  {
    ignores: ['node_modules/', 'build/', 'dist/', 'public/'],
  },

  js.configs.recommended,
  importPlugin.flatConfigs.recommended,

  // Base settings and rules for every file.
  {
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
    },
    linterOptions: {
      reportUnusedDisableDirectives: 'error',
    },
    plugins: {
      '@stylistic': stylistic,
    },
    settings: {
      'import/resolver': {
        node: { extensions: ['.js', '.jsx', '.mjs'], },
      },
    },
    rules: {
      // Best practices kept from airbnb.
      'arrow-body-style': ['error', 'as-needed'],
      'consistent-return': 'error',
      curly: ['error', 'multi-line'],
      'default-case': 'error',
      'dot-notation': 'error',
      eqeqeq: ['error', 'always', { null: 'ignore', }],
      'no-await-in-loop': 'error',
      'no-console': ['error', { allow: ['warn', 'error'], }],
      'no-continue': 'error',
      'no-else-return': ['error', { allowElseIf: false, }],
      'no-nested-ternary': 'error',
      'no-param-reassign': ['error', { props: true, }],
      'no-shadow': 'error',
      'no-unneeded-ternary': ['error', { defaultAssignment: false, }],
      'no-unused-expressions': 'error',
      'no-use-before-define': ['error', { functions: true, classes: true, variables: true, }],
      'no-useless-concat': 'error',
      'no-useless-return': 'error',
      'no-var': 'error',
      'object-shorthand': ['error', 'always', { avoidQuotes: true, }],
      'prefer-arrow-callback': ['error', { allowNamedFunctions: false, }],
      'prefer-const': ['error', { destructuring: 'any', }],
      'prefer-destructuring': ['error', { object: true, array: false, }],
      'prefer-template': 'error',
      radix: 'error',

      'import/extensions': ['error', 'ignorePackages', { js: 'never', jsx: 'never', }],
      'import/first': 'error',
      'import/newline-after-import': 'error',
      'import/no-extraneous-dependencies': ['error', {
        devDependencies: ['test/**', 'scripts/**', 'migrations/**', '*.config.{js,mjs}'],
      }],

      // Formatting (the airbnb style the code is written in).
      '@stylistic/arrow-parens': ['error', 'always'],
      '@stylistic/arrow-spacing': 'error',
      '@stylistic/block-spacing': 'error',
      '@stylistic/brace-style': ['error', '1tbs', { allowSingleLine: true, }],
      '@stylistic/comma-dangle': ['error', {
        arrays: 'only-multiline',
        objects: 'always',
        imports: 'only-multiline',
        exports: 'only-multiline',
        functions: 'never',
      }],
      '@stylistic/comma-spacing': 'error',
      '@stylistic/comma-style': 'error',
      '@stylistic/computed-property-spacing': 'error',
      '@stylistic/dot-location': ['error', 'property'],
      '@stylistic/eol-last': 'error',
      '@stylistic/function-call-spacing': 'error',
      '@stylistic/implicit-arrow-linebreak': ['error', 'beside'],
      '@stylistic/indent': ['error', 2, { SwitchCase: 1, }],
      // Deprecated in @stylistic 6 in favour of list-style, which can't express this style
      // (it wants one item per line in any multi-line list). They still work; each lint run
      // prints a deprecation warning for them. Swap when a later @stylistic removes them.
      '@stylistic/array-bracket-spacing': ['error', 'never'],
      '@stylistic/function-paren-newline': ['error', 'consistent'],
      '@stylistic/object-curly-newline': ['error', { consistent: true, }],
      '@stylistic/object-curly-spacing': ['error', 'always'],
      '@stylistic/key-spacing': 'error',
      '@stylistic/keyword-spacing': 'error',
      '@stylistic/lines-between-class-members': ['error', 'always', { exceptAfterSingleLine: true, }],
      '@stylistic/max-len': ['error', {
        code: 100,
        ignoreUrls: true,
        ignoreStrings: true,
        ignoreTemplateLiterals: true,
        ignoreRegExpLiterals: true,
      }],
      '@stylistic/new-parens': 'error',
      '@stylistic/no-extra-semi': 'error',
      '@stylistic/no-floating-decimal': 'error',
      '@stylistic/no-multi-spaces': 'error',
      '@stylistic/no-multiple-empty-lines': ['error', { max: 2, }],
      '@stylistic/no-trailing-spaces': 'error',
      '@stylistic/no-whitespace-before-property': 'error',
      '@stylistic/nonblock-statement-body-position': ['error', 'beside'],
      '@stylistic/operator-linebreak': ['error', 'before', { overrides: { '=': 'none', }, }],
      '@stylistic/padded-blocks': ['error', 'never'],
      '@stylistic/quote-props': ['error', 'as-needed', { keywords: false, }],
      '@stylistic/quotes': ['error', 'single', { avoidEscape: true, }],
      '@stylistic/rest-spread-spacing': 'error',
      '@stylistic/semi': ['error', 'always'],
      '@stylistic/semi-spacing': 'error',
      '@stylistic/space-before-blocks': 'error',
      '@stylistic/space-before-function-paren': ['error', {
        anonymous: 'always',
        named: 'never',
        asyncArrow: 'always',
      }],
      '@stylistic/space-in-parens': ['error', 'never'],
      '@stylistic/space-infix-ops': 'error',
      '@stylistic/space-unary-ops': 'error',
      '@stylistic/spaced-comment': ['error', 'always', { block: { balanced: true, }, }],
      '@stylistic/template-curly-spacing': 'error',
      '@stylistic/wrap-iife': ['error', 'outside'],
    },
  },

  // Front end: browser + React 16 (classic JSX transform, so React must be in scope).
  {
    files: ['src/**/*.{js,jsx}'],
    ...react.configs.flat.recommended,
  },
  {
    // Only the classic hooks rules (as airbnb/hooks had). react-hooks 7's recommended set adds
    // React Compiler rules (set-state-in-effect, static-components, ...) aimed at React 19.
    files: ['src/**/*.{js,jsx}'],
    plugins: { 'react-hooks': reactHooks, },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'error',
    },
  },
  {
    files: ['src/**/*.{js,jsx}'],
    ...jsxA11y.flatConfigs.recommended,
  },
  {
    files: ['src/**/*.{js,jsx}'],
    languageOptions: {
      globals: globals.browser,
      parserOptions: { ecmaFeatures: { jsx: true, }, },
    },
    settings: {
      // Not 'detect': React 16 is pinned, and an explicit version keeps the plugin
      // from looking it up through APIs ESLint 10 dropped.
      react: { version: '16.14', },
    },
    rules: {
      'react/jsx-boolean-value': ['error', 'never'],
      'react/jsx-curly-brace-presence': ['error', { props: 'never', children: 'never', }],
      // react/jsx-filename-extension is left out: it calls context.getFilename(),
      // which ESLint 10 removed, and crashes the run (eslint-plugin-react 7.37.5).
      'react/jsx-fragments': ['error', 'syntax'],
      'react/jsx-no-useless-fragment': 'error',
      'react/self-closing-comp': 'error',

      '@stylistic/jsx-closing-bracket-location': ['error', 'line-aligned'],
      '@stylistic/jsx-closing-tag-location': 'error',
      '@stylistic/jsx-curly-spacing': ['error', 'never'],
      '@stylistic/jsx-equals-spacing': ['error', 'never'],
      '@stylistic/jsx-first-prop-new-line': ['error', 'multiline-multiprop'],
      '@stylistic/jsx-indent-props': ['error', 2],
      '@stylistic/jsx-max-props-per-line': ['error', { maximum: 1, when: 'multiline', }],
      '@stylistic/jsx-one-expression-per-line': ['error', { allow: 'single-child', }],
      '@stylistic/jsx-quotes': ['error', 'prefer-double'],
      '@stylistic/jsx-tag-spacing': ['error', { beforeSelfClosing: 'always', }],
      '@stylistic/jsx-wrap-multilines': ['error', {
        declaration: 'parens-new-line',
        assignment: 'parens-new-line',
        return: 'parens-new-line',
        arrow: 'parens-new-line',
        condition: 'parens-new-line',
        logical: 'parens-new-line',
        prop: 'parens-new-line',
      }],
    },
  },

  // Contract ABIs are pasted JSON from the Truffle build.
  {
    files: ['src/components/js/*abi.js'],
    rules: {
      '@stylistic/quotes': 'off',
      '@stylistic/quote-props': 'off',
    },
  },

  // Contract tests: Node + mocha + truffle (CommonJS).
  {
    files: ['test/**/*.js'],
    languageOptions: {
      sourceType: 'commonjs',
      globals: { ...globals.node, ...globals.mocha, ...truffleGlobals, },
    },
  },

  // Truffle scripts and migrations: Node + truffle (CommonJS).
  {
    files: ['scripts/**/*.js', 'migrations/**/*.js', 'truffle-config.js'],
    languageOptions: {
      sourceType: 'commonjs',
      globals: { ...globals.node, ...truffleGlobals, },
    },
  },

  // Build and lint config files (ES modules run by Node).
  {
    files: ['*.config.mjs'],
    languageOptions: {
      globals: globals.node,
    },
    rules: {
      // eslint-plugin-import's node resolver can't follow ESM-only packages
      // ("exports" without "main"), such as vite and @stylistic/eslint-plugin.
      'import/no-unresolved': 'off',
    },
  },
];
