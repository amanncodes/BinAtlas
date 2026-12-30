# BinAtlas

BinAtlas analyzes Windows executable files (`.exe`) and dynamic libraries (`.dll`) and builds a local, interactive portal for exploring their dependencies and exported symbols.

It combines static import and export data with optional runtime module observations. The result helps you understand how a collection of binaries is connected before moving on to deeper reverse engineering.

## Live demo

<a href="https://amanncodes.github.io/BinAtlas/lightingservice/" target="_blank" rel="noopener noreferrer">Open the LightingService dependency graph in a new tab</a>

This portal is a published snapshot of an analysis run. To publish an updated graph, regenerate the portal, copy its contents into `public/lightingservice`, and push the change to `main`.

## What it does

- Scans a directory tree for EXE and DLL files.
- Reads static imports with Microsoft's `dumpbin`.
- Reads exported symbols, ordinals, addresses, and forwarders with `pefile`.
- Attempts to undecorate eligible C++ symbols on Windows.
- Builds a directed dependency graph and distinguishes static from runtime edges.
- Creates a static HTML portal with graph filters, per-file export reports, and global symbol search.
- Optionally launches binaries briefly and records modules loaded during startup.

BinAtlas does not disassemble code, explain function behavior, or produce a function-call graph.

## Requirements

- Windows
- Python 3.10 or newer
- Visual Studio or Visual Studio Build Tools with the C++ compiler (`cl`) and `dumpbin`
- A browser with WebGL2 support to view the graph

Run BinAtlas from a Visual Studio Developer Command Prompt or Native Tools Command Prompt so `dumpbin` and `cl` are available. The project bundles the browser libraries needed by the portal; Node.js is only needed if you want to rebuild those bundles.

## Install

From the repository root, create and activate a virtual environment, then install the Python dependency:

```powershell
python -m venv venv
venv\Scripts\Activate.ps1
python -m pip install -r app/requirements.txt
```

If PowerShell blocks activation, use the corresponding `venv\Scripts\activate.bat` command from Command Prompt.

## Run an analysis

Scan a folder of binaries and write the portal under `build/portal`:

```powershell
python -m app.binatlas.cli.main --input "C:\path\to\binaries" --output build --exclude-system --exclude-crt
```

Open the generated portal through a local HTTP server:

```powershell
Set-Location build/portal
python -m http.server 16801
```

Then visit <http://localhost:16801> in your browser. Serving the folder over HTTP allows the portal to load its local JSON and WASM assets.

## Command-line options

| Option | Description |
| --- | --- |
| `--input PATH` | Directory to scan for EXE and DLL files. Required for an analysis run. |
| `--output DIR` | Output directory. The portal is written to `DIR/portal`; default is `build`. |
| `--exclude-system` | Omit common Windows system libraries from dependency edges. |
| `--exclude-crt` | Omit listed C/C++ runtime libraries from dependency edges. |
| `--skip-dirs DIR...` | Skip matching directory names while scanning. Default: `legacy`. |
| `--lang {en,ru}` | Set the portal language option. Default: `en`. |
| `--runtime` | Enable experimental runtime module collection. |
| `--runtime-mode {all,dll,exe}` | Choose which file types to observe at runtime. Default: `all`. |
| `--runtime-limit N` | Maximum number of files selected for runtime collection. Default: `50`. |
| `--runtime-timeout MS` | Timeout for each runtime helper run. Default: `3000` ms. |
| `--runtime-include-system` | Keep configured excluded DLLs in runtime results. |
| `--runtime-verbose` | Print additional runtime collection details. |
| `--runtime-dump` | Request raw runtime dumps. This option is not implemented yet. |
| `--build-portal` | Rebuild the portal from an existing `graph.json` in the output directory. |
| `--version` | Print the program version. |
| `-h`, `--help` | Show command help. |

For example, to include runtime observations:

```powershell
python -m app.binatlas.cli.main --input "C:\path\to\binaries" --output build --exclude-system --runtime --runtime-mode exe --runtime-limit 25
```

To rebuild the HTML and assets from the existing graph without rescanning binaries:

```powershell
python -m app.binatlas.cli.main --build-portal --output build
```

## Output files

The output directory contains `portal/`, which includes:

- `index.html` and the CSS, JavaScript, image, and bundled library assets used by the portal.
- `graph.json`, containing graph nodes, dependency edges, and export counts.
- `search_index.json`, used by global symbol search.
- `exports/`, containing JSON and text export reports for scanned binaries.

Each graph node represents a binary filename. Edges point from the binary that imports or loads a module to that module. Static and runtime observations are marked separately. Windows libraries can be filtered to reduce graph noise.

## How the project is organized

```text
app/
  binatlas/
    cli/          command-line arguments and entry point
    core/         configuration, scanning, graph, and pipeline
    analysis/
      static/     import and export extraction
      runtime/    optional runtime module collection
    export/       graph and export report serialization
    portal/       portal asset and HTML generation
    runtime/      C++ runtime helper sources
    utils/        symbol handling and logging
  template/       portal HTML, CSS, JavaScript, and browser libraries
  web/            tooling for rebuilding bundled browser libraries
docs/             Windows build and run instructions
```

## Runtime analysis notes

Runtime mode is experimental. It starts an EXE or loads a DLL using a helper process, waits briefly, records the modules visible at that point, and then terminates the helper process. It is a startup snapshot, not a full execution trace, so modules loaded later may not appear. Run it only on binaries you are comfortable executing.

## Front-end libraries

The portal graph uses Cosmograph and locally bundled DuckDB WASM assets. Node.js 20 or newer is needed only to rebuild these assets:

```powershell
Set-Location app/web
npm install
npm run build
```

Cosmograph is distributed under CC-BY-NC-4.0, which restricts commercial use of that library. Review its included license at `app/template/libs/COSMOGRAPH-LICENSE.txt` before commercial use.

## Known limitations

- Import collection depends on the output format of Microsoft's `dumpbin`.
- Runtime results cover only a brief startup observation and are architecture dependent.
- The graph is based on module dependencies, not function calls or code behavior.
- Binaries with the same filename in different directories share one graph node.
- Export cleanup and symbol undecoration are heuristic and may not classify every symbol as expected.
