import {assistantServer} from './assistant-server.js'
import {defineConfig} from 'vite'
import {resolve} from 'node:path'
import {covers} from './covers-server.js'

function install(server) {
  server.middlewares.use(assistantServer())
  server.middlewares.use(covers(resolve(server.config.root,'caratulas')))
}

export default defineConfig({
  server:{watch:{ignored:['**/caratulas/**']}},
  plugins:[{name:'justmusic-covers',configureServer:install,configurePreviewServer:install}]
})
