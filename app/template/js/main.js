// DOM refs
const sideBody = document.getElementById('sideBody')
const searchInput = document.getElementById('search')
const apiOnlyCheckbox = document.getElementById('apiOnly')
const showLabelsCheckbox = document.getElementById('showLabels')
const resetViewBtn = document.getElementById('resetView')
const input = document.getElementById('globalSearchInput')
const openBtn = document.getElementById('openGlobalSearch')

if (openBtn) {
	openBtn.addEventListener('click', () => {
		openSearch()
	})
}

input.placeholder = t('search_global')
input.addEventListener('input', () => {
	const q = input.value.trim()

	if (!q) return

	const results = searchExports(q)
	renderSearchResults(results)
})

document.getElementById('searchClose').onclick = closeSearch

// utils
function escapeHtml(str) {
	return String(str)
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;')
		.replaceAll('"', '&quot;')
		.replaceAll("'", '&#039;')
}

async function fetchTextFile(path) {
	const res = await fetch(path)
	if (!res.ok) throw new Error(`HTTP ${res.status}`)
	return await res.text()
}

async function fetchJsonFile(path) {
	const res = await fetch(path)
	if (!res.ok) throw new Error(`HTTP ${res.status}`)
	return await res.json()
}

// global API (ВАЖНО)
window.showExports = function (encodedId) {
	const nodeId = decodeURIComponent(encodedId)
	loadExportsForNode(nodeId)
}

window.copyExportsJson = async function (encodedId) {
	const nodeId = decodeURIComponent(encodedId)
	const fileBase = getNodeFileBase(nodeId)
	const jsonPath = `exports/${fileBase}.json`

	try {
		const text = await fetchTextFile(jsonPath)
		await copyTextToClipboard(text, `${fileBase}.json ${t('copied')}`)
	} catch (err) {
		showToast(`${t('json_failed')}: ${err.message}`)
	}
}

window.copyExportsTxt = async function (encodedId) {
	const nodeId = decodeURIComponent(encodedId)
	const fileBase = getNodeFileBase(nodeId)
	const txtPath = `exports/${fileBase}.txt`

	try {
		const text = await fetchTextFile(txtPath)
		await copyTextToClipboard(text, `${fileBase}.txt ${t('copied')}`)
	} catch (err) {
		showToast(`${t('txt_failed')}: ${err.message}`)
	}
}

// UI logic
let searchTimer = null

function applySearch() {
	clearTimeout(searchTimer)
	searchTimer = setTimeout(() => {
		GraphView.setSearch(searchInput.value.trim().toLowerCase())
	}, 200)
}

// events
searchInput.addEventListener('input', applySearch)
apiOnlyCheckbox.addEventListener('change', () => {
	GraphView.setFilters({ apiOnly: apiOnlyCheckbox.checked })
})
showLabelsCheckbox.addEventListener('change', () => {
	GraphView.setLabels(showLabelsCheckbox.checked)
})

resetViewBtn.addEventListener('click', () => {
	clearTimeout(searchTimer)
	searchInput.value = ''
	apiOnlyCheckbox.checked = false
	delete sideBody.dataset.activeNode
	sideBody.textContent = t('click_node')
	GraphView.reset()
})

window.addEventListener('DOMContentLoaded', () => {
	applyTranslations()

	// respect checkbox / input values the browser restored after a reload
	GraphView.search = searchInput.value.trim().toLowerCase()
	GraphView.labels = showLabelsCheckbox.checked
	Object.assign(GraphView.filters, {
		apiOnly: apiOnlyCheckbox.checked,
		showStatic: document.getElementById('toggleStatic').checked,
		showRuntime: document.getElementById('toggleRuntime').checked,
	})
	GraphView.init()
})
