import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Identificador único de cada publicación. Se incrusta en la app y se
// publica en /version.json: si la app abierta ve un número distinto en el
// servidor, muestra el aviso "Hay una nueva versión de Holí lista".
const BUILD_ID = new Date().toISOString()

function versionFile() {
  return {
    name: 'holi-version-file',
    apply: 'build',
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ build: BUILD_ID }) })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), versionFile()],
  define: {
    __BUILD_ID__: JSON.stringify(BUILD_ID),
  },
})
