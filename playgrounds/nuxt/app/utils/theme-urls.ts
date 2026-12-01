// The URLs of the themes the page imports as `#build/ui/<slug>`, nested ones (`content/content-navigation`) included.
export const themeUrls = import.meta.glob<string>('#build/ui/**/*.ts', { query: '?url', import: 'default', eager: true })
