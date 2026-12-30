const i18n = {
	en: {
		title: 'BinAtlas Dependency Graph',

		search_placeholder: 'search dll...',
		reset: 'reset',
		api_only: 'api only',
		labels: 'labels',
		node_info: 'Node info',
		click_node: 'Click a node.',

		degree: 'degree',
		clean_exports: 'clean exports',
		raw_exports: 'raw exports',
		api: 'api',
		imports_from: 'imports from',
		imports_to: 'imports to',

		actions: 'Actions',
		load_exports: 'load exports',
		copy_json: 'copy .json',
		copy_txt: 'copy .txt',

		exports: 'Exports',
		not_loaded: 'Exports not loaded yet.',
		no_clean: 'No clean exports.',
		load_error: 'Failed to load',
		not_scanned: 'Not scanned: this file is outside the analysed folder, so its exports are unknown.',
		loading: 'loading',

		undecorated: 'undecorated',
		ordinal: 'ordinal',
		address: 'address',

		ordinal_only: '(ordinal only)',

		yes: 'yes',
		no: 'no',

		clipboard_failed: 'clipboard failed',
		json_failed: 'json failed',
		txt_failed: 'txt failed',
		copied: 'copied',

		filter_all: 'all',
		filter_reverse: 'reverse',
		filter_clean: 'clean',
		filter_raw: 'raw',
		empty: 'empty',

		dll: 'dll',
		undec_short: 'undec',
		no_results: 'no results',
		search_global: 'search exports...',

		close: 'close',
		language: 'language',

		footer_created_by: 'Created by',
		footer_github: 'Based on BinNexus (GitHub)',

		runtime: 'runtime',
		static: 'static',
	},
}

let currentLang = 'en'

function t(key) {
	return i18n[currentLang][key] || key
}
