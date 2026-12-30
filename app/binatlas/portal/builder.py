import shutil
import json

from app.binatlas.core.config import Config
from app.binatlas.export.search_index import SEARCH_INDEX


class PortalBuilder:

    def __init__(self, config: Config):
        self.config = config

    def build(self, graph, keep_search_index: bool = False):
        self._copy_assets()
        self._write_graph(graph)
        self._write_html()

        # --build-portal does not re-scan binaries, so SEARCH_INDEX is empty there
        if not (keep_search_index and (self.config.portal_dir / "search_index.json").exists()):
            self._write_search()

    def _copy_assets(self):
        shutil.copytree(self.config.template_css, self.config.portal_css, dirs_exist_ok=True)
        shutil.copytree(self.config.template_js, self.config.portal_js, dirs_exist_ok=True)
        shutil.copytree(self.config.template_libs, self.config.portal_libs, dirs_exist_ok=True)
        shutil.copytree(self.config.template_img, self.config.portal_img, dirs_exist_ok=True)

    def _write_graph(self, graph):
        data = f"const data = {json.dumps(graph)};"
        (self.config.portal_js / "data.js").write_text(data, encoding="utf-8")

    def _write_search(self):
        with open(self.config.portal_dir / "search_index.json", "w", encoding="utf-8") as f:
            json.dump(SEARCH_INDEX, f, ensure_ascii=False, indent=2)

    def _write_html(self):
        html = self.config.template_html.read_text(encoding="utf-8")
        html = html.replace("__LANG__", self.config.lang)

        (self.config.portal_dir / "index.html").write_text(html, encoding="utf-8")