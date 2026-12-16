import type { Meta, StoryObj } from '@storybook/react-vite'
import { BentoCell } from './BentoCell'

const meta = {
  title: 'Molecules/BentoCell',
  component: BentoCell,
  tags: ['autodocs'],
  args: {
    title: 'Subscriptions',
    subtitle: 'Recurring charges packed in one compartment.',
    children: <p className="font-body text-lg text-ink">Netflix · $15.49 monthly</p>,
  },
} satisfies Meta<typeof BentoCell>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const WithActions: Story = {
  args: {
    actions: (
      <button type="button" className="bento-btn bento-btn-primary">
        Open tab
      </button>
    ),
  },
}
