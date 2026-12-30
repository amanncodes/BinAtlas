import { build } from 'esbuild'
import { copyFileSync } from 'node:fs'

const libs = '../template/libs'

await build({
	entryPoints: ['entry.js'],
	bundle: true,
	minify: true,
	format: 'iife',
	globalName: 'CosmographLib',
	target: 'es2022',
	legalComments: 'eof',
	banner: {
		js: '/* Includes @cosmograph/cosmograph 2.6.1, (c) Cosmograph, CC-BY-NC-4.0 (non-commercial use only) https://cosmograph.app */',
	},
	define: { 'process.env.NODE_ENV': '"production"' },
	outfile: `${libs}/cosmograph.bundle.js`,
})

for (const f of ['duckdb-eh.wasm', 'duckdb-browser-eh.worker.js']) {
	copyFileSync(`node_modules/@duckdb/duckdb-wasm/dist/${f}`, `${libs}/${f}`)
}
copyFileSync('node_modules/@cosmograph/cosmograph/LICENSE', `${libs}/COSMOGRAPH-LICENSE.txt`)
