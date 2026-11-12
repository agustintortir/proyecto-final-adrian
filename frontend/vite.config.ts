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
    chunkSizeWarningLimit: 1200, // Ant Design es grande por sí solo; evitamos el aviso
    rollupOptions: {
      output: {
        // Separamos las librerías en archivos propios: el navegador las guarda en caché
        // y no las vuelve a descargar cuando cambia el código de la app.
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          antd: ['antd', '@ant-design/icons'],
          utils: ['axios', 'dayjs'],
        },
      },
    },
  },
});
