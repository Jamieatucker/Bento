import type { StorybookConfig } from '@storybook/react-vite'

const config: StorybookConfig = {
  stories: ['../src/**/*.stories.@(ts|tsx)'],
  addons: ['@storybook/addon-a11y', '@storybook/addon-docs'],
  framework: {
    name: '@storybook/react-vite',
    options: {},
  },
  async viteFinal(viteConfig) {
    const flat = (viteConfig.plugins ?? []).flat(Infinity)
    viteConfig.publicDir = false
    viteConfig.plugins = flat.filter((plugin) => {
      const name =
        plugin && typeof plugin === 'object' && 'name' in plugin
          ? String((plugin as { name?: string }).name)
          : ''
      return !name.toLowerCase().includes('pwa')
    })
    return viteConfig
  },
}

export default config
