import { defineManifest } from '@crxjs/vite-plugin'

export default defineManifest({
  manifest_version: 3,
  name: 'Teklif Sepeti',
  description: 'E-ticaret sitelerinde egitim yaparak Teklif Sepeti olusturur, Excel/PDF cikti uretir.',
  version: '1.0.0',
  action: {
    default_popup: 'src/pages/popup/index.html',
    default_icon: {
      '16': 'icons/icon16.png',
      '48': 'icons/icon48.png',
      '128': 'icons/icon128.png',
    },
  },
  icons: {
    '16': 'icons/icon16.png',
    '48': 'icons/icon48.png',
    '128': 'icons/icon128.png',
  },
  options_page: 'src/pages/options/index.html',
  background: {
    service_worker: 'src/pages/background/index.ts',
    type: 'module',
  },
  permissions: ['storage', 'downloads', 'activeTab'],
  host_permissions: ['<all_urls>'],
  content_scripts: [
    {
      matches: ['<all_urls>'],
      js: ['src/pages/content/index.ts'],
    },
  ],
  web_accessible_resources: [
    {
      resources: ['assets/*', 'src/pages/pdf/*'],
      matches: ['<all_urls>'],
    },
  ],
})
