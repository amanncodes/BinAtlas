// Bundled into ../template/libs/cosmograph.bundle.js as window.CosmographLib
import { Cosmograph } from '@cosmograph/cosmograph'
import * as duckdb from '@duckdb/duckdb-wasm'

// Cosmograph would otherwise download DuckDB from jsDelivr at runtime.
// We hand it an instance that loads from the portal's own libs/ folder.
async function createLocalDuckDB(libsUrl) {
	const base = new URL(libsUrl, document.baseURI)
	const worker = new Worker(new URL('duckdb-browser-eh.worker.js', base))
	const db = new duckdb.AsyncDuckDB(new duckdb.VoidLogger(), worker)
	await db.instantiate(new URL('duckdb-eh.wasm', base).href)
	const connection = await db.connect()
	return { duckdb: db, connection }
}

export { Cosmograph, createLocalDuckDB }
