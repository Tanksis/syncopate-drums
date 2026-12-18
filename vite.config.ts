/// <reference types="vitest/config" />
import { execSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

/**
 * The build the app reports (Help's About, the feedback form): the package version and the short
 * commit, from git, else CI's GITHUB_SHA, else the version alone.
 */
function appBuild(): string {
  const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string }
  let commit = ''
  try {
    commit = execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim()
  } catch {
    commit = process.env.GITHUB_SHA?.slice(0, 7) ?? ''
  }
  return commit ? `${version}+${commit}` : version
}

// Served from GitHub Pages at https://tanksis.github.io/syncopate-drums/; the desktop app carries its own copy.
export default defineConfig(({ mode }) => ({
  base: mode === 'desktop' ? '/' : '/syncopate-drums/',
  build: { outDir: mode === 'desktop' ? 'dist-desktop' : 'dist' },
  server: { watch: { ignored: ['**/src-tauri/**'] } },
  plugins: [react(), tailwindcss()],
  define: { __APP_BUILD__: JSON.stringify(appBuild()) },
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    include: ['src/**/*.test.ts'],
  },
}))
