import {defineConfig} from 'vite'; import {viteSingleFile} from 'vite-plugin-singlefile';
export default defineConfig(({mode})=>({base:'./',plugins:mode==='single'?[viteSingleFile()]:[],
 define:{__SINGLE__:JSON.stringify(mode==='single')},
 build:{outDir:mode==='single'?'dist-single':'dist',assetsInlineLimit:mode==='single'?1e8:4096,chunkSizeWarningLimit:1200}}));
