import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import designSystem from './eslint-rules/design-system.js'

export default tseslint.config(
  { ignores: ['dist'] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': [
        'warn',
        { allowConstantExport: true },
      ],
    },
  },
  // Elevata design system guard — see DESIGN_SYSTEM.md
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: [
      'src/lib/tokens.ts',
      // Intentional dark "live classroom" theme
      'src/assets/components/VirtualTrainingAttendeeModal.tsx',
      'src/assets/components/VirtualTrainingDeliveryModal.tsx',
    ],
    plugins: { elevata: designSystem },
    rules: {
      'elevata/no-off-system-classes': 'warn',
    },
  },
)
