import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Configuración de Vite: servidor de desarrollo en http://localhost:5173
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true, // si el puerto está ocupado, avisa en lugar de usar otro (CORS depende de él)
  },
  build: {
    chunkSizeWarningLimit: 2000, // Ant Design es grande; evitamos el aviso
  },
});
