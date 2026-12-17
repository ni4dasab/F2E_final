import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'fs'
import path from 'path'

export default defineConfig({
  base: '/F2E_final/',
  plugins: [
    react(),
    {
      name: 'serve-and-copy-root-images',
      // 1. 本地開發時 (npm run dev)：直接讀取最外層 images 資料夾
      configureServer(server) {
        server.middlewares.use('/images', (req, res, next) => {
          const filePath = path.join(process.cwd(), 'images', decodeURIComponent(req.url))
          if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
            fs.createReadStream(filePath).pipe(res)
          } else {
            next()
          }
        })
      },
      // 2. 打包時 (npm run build)：自動把整個 images 資料夾複製到 dist/images
      closeBundle() {
        const srcDir = path.join(process.cwd(), 'images')
        const destDir = path.join(process.cwd(), 'dist', 'images')
        if (fs.existsSync(srcDir)) {
          fs.cpSync(srcDir, destDir, { recursive: true })
        }
      },
    },
  ],
})
