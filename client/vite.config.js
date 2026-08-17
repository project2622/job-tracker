// import { defineConfig } from 'vite';
// import react from '@vitejs/plugin-react';

// export default defineConfig({
//   plugins: [react()],
//   server: {
//     proxy: {
//       // HTTP API requests
//       '/api': {
//         target:      'http://localhost:5000',
//         changeOrigin: true,
//       },
//       // Socket.IO WebSocket — this is the critical fix
//       '/socket.io': {
//         target:      'http://localhost:5000',
//         changeOrigin: true,
//         ws:           true,   // ← enables WebSocket proxying
//       },
//     },
//   },
// });


// import { defineConfig } from 'vite'
// import react from '@vitejs/plugin-react'

// export default defineConfig({
//   plugins: [react()],
// })



import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
  }
})