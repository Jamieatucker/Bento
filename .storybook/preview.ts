import type { Preview } from '@storybook/react-vite'
import '../src/index.css'

const preview: Preview = {
  parameters: {
    layout: 'centered',
    backgrounds: {
      default: 'lacquer',
      values: [{ name: 'lacquer', value: '#120C0A' }],
    },
    a11y: { test: 'todo' },
  },
}

export default preview
