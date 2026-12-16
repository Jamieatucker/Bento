import type { Meta, StoryObj } from '@storybook/react-vite'
import { NavTabs } from './NavTabs'

const meta = {
  title: 'Organisms/NavTabs',
  component: NavTabs,
  tags: ['autodocs'],
  args: {
    active: 'dashboard',
    onChange: () => undefined,
  },
} satisfies Meta<typeof NavTabs>

export default meta
type Story = StoryObj<typeof meta>

export const DigestActive: Story = {}

export const SettingsActive: Story = {
  args: { active: 'import' },
}
