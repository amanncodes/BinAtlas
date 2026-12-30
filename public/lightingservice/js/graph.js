let currentExports = []
let currentFilter = 'all'

function getNodeFileBase(nodeId) {
	return nodeId.replace(/\.(dll|exe)$/i, '')
}

function escapeHtml(str) {
	return String(str)
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;')
		.replaceAll('"', '&quot;')
		.replaceAll("'", '&#039;')
}

// ---------- graph data ----------
const isHelper = id => id.toLowerCase().includes('dll_loader')

const ALL_NODES = data.nodes
	.filter(n => !isHelper(n.id))
	.map(n => ({
		id: n.id,
		degree: n.degree ?? 0,
		export_count: n.export_count ?? 0,
		export_raw_count: n.export_raw_count ?? 0,
		has_api: !!n.has_api,
		color: n.color || AppConfig.defaultNodeColor,
	}))

const ALL_EDGES = data.edges.filter(e => !isHelper(e.source) && !isHelper(e.target))

const NODE_BY_ID = new Map(ALL_NODES.map(n => [n.id, n]))

// node colour by number of clean exports
const tierColor = count => {
	if (count >= 20) return '#f472b6'
	if (count >= 10) return '#a78bfa'
	if (count >= 3) return '#38bdf8'
	if (count >= 1) return '#2dd4bf'
	return '#5b6784'
}

// ---------- view state ----------
const GraphView = {
	filters: { apiOnly: false, showStatic: true, showRuntime: true },
	search: '',
	labels: true,
	focusedId: null,
	autoFit: true,

	graph: null,
	nodes: [], // currently visible, array position = Cosmograph point index
	edges: [],
	indexById: new Map(),
	queue: Promise.resolve(),

	init() {
		this.ready = this.render(true)
		return this.ready
	},

	computeVisible() {
		const { apiOnly, showStatic, showRuntime } = this.filters
		const edges = ALL_EDGES.filter(
			e => (e.is_static && showStatic) || (e.is_runtime && showRuntime),
		)

		let nodes = ALL_NODES

		// With one edge type switched off, drop nodes left without any edge
		if (!showStatic || !showRuntime) {
			const linked = new Set(edges.flatMap(e => [e.source, e.target]))
			nodes = nodes.filter(n => linked.has(n.id))
		}

		if (apiOnly) nodes = nodes.filter(n => n.has_api)

		const ids = new Set(nodes.map(n => n.id))

		return {
			nodes,
			edges: edges.filter(e => ids.has(e.source) && ids.has(e.target)),
		}
	},

	buildConfig() {
		const { nodes, edges } = this.computeVisible()
		this.nodes = nodes
		this.edges = edges
		this.indexById = new Map(nodes.map((n, i) => [n.id, i]))

		const points = nodes.map((n, idx) => ({
			idx,
			id: n.id,
			label: n.export_count >= 1 ? `${n.id} · ${n.export_count} exp` : n.id,
			color: tierColor(n.export_count),
			size: 8 + Math.min(n.degree * 0.5, 16),
		}))

		const links = edges.map(e => {
			const runtimeOnly = e.is_runtime && !e.is_static
			return {
				source: e.source,
				target: e.target,
				sourceidx: this.indexById.get(e.source),
				targetidx: this.indexById.get(e.target),
				color: runtimeOnly ? '#fbbf24' : '#6478f0',
				width: runtimeOnly ? 2 : 1.2,
			}
		})

		return {
			points,
			pointIdBy: 'id',
			pointIndexBy: 'idx',
			pointColorBy: 'color',
			pointColorStrategy: 'direct',
			pointSizeBy: 'size',
			pointSizeStrategy: 'direct',
			pointLabelBy: 'label',

			// Cosmograph rejects an empty links table, so omit it instead
			links: links.length ? links : undefined,
			linkSourceBy: links.length ? 'source' : undefined,
			linkSourceIndexBy: links.length ? 'sourceidx' : undefined,
			linkTargetBy: links.length ? 'target' : undefined,
			linkTargetIndexBy: links.length ? 'targetidx' : undefined,
			linkColorBy: links.length ? 'color' : undefined,
			linkColorStrategy: links.length ? 'direct' : undefined,
			linkWidthBy: links.length ? 'width' : undefined,
			linkWidthStrategy: links.length ? 'direct' : undefined,
			linkDefaultArrows: true,
			linkArrowsSizeScale: 0.8,
			linkOpacity: 0.55,
			curvedLinks: false,
			renderHoveredPointRing: true,
			hoveredPointRingColor: '#f8fafc',
			linkGreyoutOpacity: 0.04,
			pointGreyoutOpacity: 0.08,
			scaleLinksOnZoom: false,

			showLabels: this.labels,
			showDynamicLabels: this.labels,
			showTopLabels: this.labels,
			showTopLabelsLimit: 40,
			showHoveredPointLabel: true,
			selectPointOnClick: false,
			selectPointOnLabelClick: false,
			focusPointOnClick: false,
			focusPointOnLabelClick: false,
			resetSelectionOnEmptyCanvasClick: false,

			backgroundColor: '#0b1020',
			spaceSize: 4096,
			simulationRepulsion: 10,
			simulationLinkDistance: 60,
			simulationLinkSpring: 0.3,
			simulationGravity: 0.3,
			simulationDecay: 2000,
			fitViewOnInit: true,
			fitViewDelay: 1200,
			fitViewPadding: 0.25,
			preservePointPositionsOnDataUpdate: true,
			statusIndicatorMode: 'text',
			disableLogging: true,

			// refit once the layout has settled, unless the user has taken over the view
			onSimulationEnd: () => {
				if (this.autoFit) this.graph.fitView(400, 0.25)
				this.autoFit = false
			},

			onPointClick: index => this.handleClick(this.nodes[index]?.id),
			onLabelClick: (index, id) => this.handleClick(id),
			onBackgroundClick: () => this.handleBackground(),
		}
	},

	// Data updates are asynchronous, so run them one after another
	render(first = false) {
		this.queue = this.queue
			.then(async () => {
				const config = this.buildConfig()
				const container = document.getElementById('cy')

				// Cosmograph rejects an empty points table: hide the canvas instead
				container.style.visibility = config.points.length ? '' : 'hidden'
				if (!config.points.length && this.graph) return

				if (first) {
					const db = await CosmographLib.createLocalDuckDB('libs/')
					this.graph = new CosmographLib.Cosmograph(container, config, db)

					for (const type of ['wheel', 'pointerdown']) {
						container.addEventListener(type, () => (this.autoFit = false), {
							capture: true,
							passive: true,
						})
					}
					for (const delay of [3000, 6000, 12000]) {
						setTimeout(() => this.autoFit && this.graph.fitView(400, 0.25), delay)
					}
				} else {
					await this.graph.setConfig(config)
				}

				await this.graph.dataUploaded()
				this.applyFocus()
			})
			.catch(err => {
				console.error(err)
				showToast(`graph error: ${err.message}`)
			})

		return this.queue
	},

	applyFocus() {
		if (!this.graph) return

		const index = this.indexById.get(this.focusedId)

		if (index === undefined) {
			const hits = this.searchHits()

			if (hits.length) {
				this.graph.unselectAllLinks()
				this.graph.selectPoints(hits)
				return
			}

			this.graph.unselectAllPoints(true)
			return
		}

		// the clicked node, its direct neighbours, and only the edges touching it
		const points = new Set([index])
		const links = []

		this.edges.forEach((e, i) => {
			if (e.source === this.focusedId || e.target === this.focusedId) {
				links.push(i)
				points.add(this.indexById.get(e.source))
				points.add(this.indexById.get(e.target))
			}
		})

		this.graph.selectPoints([...points])
		this.graph.selectLinks(links.length ? links : null)
	},

	searchHits() {
		if (!this.search) return []

		return this.nodes.flatMap((n, i) =>
			n.id.toLowerCase().includes(this.search) ? [i] : [],
		)
	},

	handleClick(id) {
		const node = NODE_BY_ID.get(id)
		if (!node) return

		this.focusedId = id
		currentFilter = 'all'
		this.applyFocus()

		renderNodeInfo(node)
		initExportFilters()
		applyActiveFilterUI()
		loadExportsForNode(id)
	},

	handleBackground() {
		this.focusedId = null
		this.applyFocus()
		delete sideBody.dataset.activeNode
		sideBody.textContent = t('click_node')
	},

	setFilters(changes) {
		Object.assign(this.filters, changes)
		return this.render().then(() => this.refit())
	},

	setSearch(value) {
		this.search = value
		this.focusedId = null
		delete sideBody.dataset.activeNode
		sideBody.textContent = t('click_node')
		this.applyFocus()

		const hits = this.searchHits()
		if (!hits.length) return this.refit()

		// frame the matches together with their direct neighbours for context
		this.refitTimers?.forEach(clearTimeout)
		const near = this.graph?.getNeighboringPointIndices(hits) ?? []
		this.graph?.fitViewByIndices([...new Set([...hits, ...near])], 400, 0.2)
	},

	// nodes keep moving for a while after a data change, so frame them more than once
	refit() {
		this.refitTimers?.forEach(clearTimeout)
		this.refitTimers = [700, 2500, 5000].map(delay =>
			setTimeout(() => this.graph?.fitView(400, 0.2), delay),
		)
	},

	setLabels(show) {
		this.labels = show
		return this.render()
	},

	reset() {
		this.focusedId = null
		this.search = ''
		this.filters.apiOnly = false
		return this.render().then(() => this.refit())
	},
}

function initExportFilters() {
	document.querySelectorAll('.exports-filter button').forEach(btn => {
		btn.onclick = () => {
			document
				.querySelectorAll('.exports-filter button')
				.forEach(b => b.classList.remove('active'))

			btn.classList.add('active')
			currentFilter = btn.dataset.filter

			document
				.querySelectorAll('.exports-filter button')
				.forEach(b => b.classList.remove('active'))

			btn.classList.add('active')

			renderExports()
		}
	})
}

function applyActiveFilterUI() {
	document.querySelectorAll('.exports-filter button').forEach(btn => {
		btn.classList.toggle('active', btn.dataset.filter === currentFilter)
	})
}

function renderNodeInfo(d) {
	const incoming = ALL_EDGES.filter(e => e.target === d.id).length
	const outgoing = ALL_EDGES.filter(e => e.source === d.id).length

	sideBody.dataset.activeNode = d.id

	sideBody.innerHTML = `
					<div class="panel-card">
						<div class="panel-title">${escapeHtml(d.id)}</div>

						<div class="meta-grid">
							<div class="meta-key">${t('degree')}</div>
							<div class="meta-value"><span class="badge">${d.degree}</span></div>

							<div class="meta-key">${t('clean_exports')}</div>
							<div class="meta-value"><span class="badge">${d.export_count}</span></div>

							<div class="meta-key">${t('raw_exports')}</div>
							<div class="meta-value"><span class="badge">${d.export_raw_count}</span></div>

							<div class="meta-key">${t('api')}</div>
							<div class="meta-value">
								<span class="badge ${d.has_api ? 'badge-yes' : ''}">
									${d.has_api ? t('yes') : t('no')}
								</span>
							</div>

							<div class="meta-key">${t('imports_from')}</div>
							<div class="meta-value"><span class="badge">${incoming}</span></div>

							<div class="meta-key">${t('imports_to')}</div>
							<div class="meta-value"><span class="badge">${outgoing}</span></div>
						</div>
					</div>

					<div class="panel-card">
						<div class="panel-title">${t('actions')}</div>
						<div class="actions">
							<button class="btn-primary" data-action="show">
								${t('load_exports')}
							</button>
							<button class="btn-subtle" data-action="json">
								${t('copy_json')}
							</button>
							<button class="btn-subtle" data-action="txt">
								${t('copy_txt')}
							</button>
						</div>
						<div class="status-line" style="margin-top:10px;">
							JSON: exports/${escapeHtml(getNodeFileBase(d.id))}.json<br>
							TXT: exports/${escapeHtml(getNodeFileBase(d.id))}.txt
						</div>
					</div>

					<div class="panel-card">
						<div class="panel-title">${t('exports')}</div>
						<div class="exports-filter">
							<button data-filter="all" class="active">${t('filter_all')}</button>
							<button data-filter="reverse">${t('filter_reverse')}</button>
						</div>
						<div id="exportsBox" class="export-list">
							<div class="mono-box">${t('not_loaded')}</div>
						</div>
					</div>
				`

	const id = encodeURIComponent(d.id)
	const actions = {
		show: window.showExports,
		json: window.copyExportsJson,
		txt: window.copyExportsTxt,
	}

	sideBody.querySelectorAll('[data-action]').forEach(btn => {
		btn.onclick = () => actions[btn.dataset.action](id)
	})
}

function renderExports() {
	const exportsBox = document.getElementById('exportsBox')
	if (!exportsBox) return

	const list = getFilteredExports()

	if (!list.length) {
		exportsBox.innerHTML = `<div class="mono-box">${t('empty')}</div>`
		return
	}

	exportsBox.innerHTML = list
		.map(item => {
			const symbol = item.symbol || t('ordinal_only')
			const clean = isClean(item)

			return `
			<div class="export-item ${clean ? 'clean' : 'raw'}">

				<span class="sym copyable" data-copy="${escapeHtml(symbol)}">
					${escapeHtml(symbol)}
				</span>

				<div class="export-row">
					<span class="k">${t('ordinal')}</span>
					<span class="value copyable" data-copy="${item.ordinal ?? ''}">
						${item.ordinal ?? ''}
					</span>
				</div>

				<div class="export-row export-address">
					<span class="k">${t('address')}</span>
					<span class="value copyable" data-copy="${escapeHtml(item.address ?? '')}">
						${escapeHtml(item.address ?? '')}
					</span>
				</div>

				${
					item.symbol_undecorated
						? `
					<div class="export-row export-undec">
						<span class="k">${t('undecorated')}</span>
						<span class="undec-text copyable" data-copy="${escapeHtml(item.symbol_undecorated)}">
							${escapeHtml(item.symbol_undecorated)}
						</span>
					</div>
					`
						: ''
				}

			</div>
		`
		})
		.join('')
}

async function loadExportsForNode(nodeId) {
	const exportsBox = document.getElementById('exportsBox')
	if (!exportsBox) return

	const fileBase = getNodeFileBase(nodeId)
	const jsonPath = `exports/${fileBase}.json`

	exportsBox.innerHTML = `
		<div class="mono-box">
			${t('loading')} ${escapeHtml(jsonPath)} ...
		</div>
	`

	try {
		const report = await fetchJsonFile(jsonPath)

		// СОХРАНЯЕМ ВСЕ
		currentExports = report.exports || []

		if (!currentExports.length) {
			exportsBox.innerHTML = `<div class="mono-box">empty</div>`
			return
		}

		renderExports()
	} catch (err) {
		if (err.message === 'HTTP 404') {
			exportsBox.innerHTML = `<div class="mono-box">${t('not_scanned')}</div>`
			return
		}

		exportsBox.innerHTML = `
			<div class="mono-box">
				${t('load_error')} ${escapeHtml(jsonPath)}
				${escapeHtml(err.message)}
			</div>
		`
	}
}

function hasUndecorated(exp) {
	return exp.symbol_undecorated && exp.symbol_undecorated.trim() !== ''
}

function isClean(exp) {
	const u = exp.symbol_undecorated
	const s = exp.symbol

	return u && u.trim() !== '' && u !== s
}

function getFilteredExports() {
	if (currentFilter === 'clean') {
		return currentExports.filter(isClean)
	}

	if (currentFilter === 'raw') {
		return currentExports.filter(e => !isClean(e))
	}

	if (currentFilter === 'reverse') {
		return currentExports.filter(e => {
			const u = e.symbol_undecorated
			return !u || u.trim() === ''
		})
	}

	return currentExports
}
