import { defineConfig } from 'wxt';

// https://wxt.dev/api/config.html
export default defineConfig({
  srcDir: 'extension',
  publicDir: 'extension/public',
  // Not ".output": macOS hides dot-folders, so it couldn't be picked in "Load unpacked".
  outDir: 'dist',
  manifest: {
    name: '__MSG_extName__',
    description: '__MSG_extDescription__',
    default_locale: 'en',
    permissions: ['storage', 'webNavigation'],
    // Needed to read the address of the current tab, to show the in-page
    // "be careful" banner, and to look up domain age (RDAP) from any registry.
    host_permissions: ['<all_urls>'],
    icons: { 16: '/icon/16.png', 32: '/icon/32.png', 48: '/icon/48.png', 128: '/icon/128.png' },
    action: {
      default_title: 'Owlert',
      default_icon: { 16: '/icon/state-plain-16.png', 32: '/icon/state-plain-32.png' },
    },
  },
});
