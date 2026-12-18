import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'

const page = (name) => fileURLToPath(new URL(`./${name}.html`, import.meta.url))

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main: page('index'),
        typing: page('typing'),
        cyber: page('cyber'),
        prompt: page('prompt'),
        login: page('login'),
      },
    },
  },
})
