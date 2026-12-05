import os
from pathlib import Path
import tempfile
import unittest
import zipfile

from launcher import import_game


class ImportTests(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.directory = Path(temporary.name)
        self.data = self.directory / "data"

    def archive(self, paths):
        archive = self.directory / "test.zip"
        with zipfile.ZipFile(archive, "w") as file:
            for path in paths:
                file.writestr(path, b"fixture")
        return archive

    def test_imports_supported_archive_layouts(self):
        for prefix in ("", "Game/"):
            with self.subTest(prefix=prefix):
                archive = self.archive(prefix + name for name in (
                    "index.html", "js/boot.js", "js/version.js", "css/style.css",
                ))
                data = self.data / ("nested" if prefix else "flat")
                index = import_game(archive, data)
                self.assertEqual(index, data / "game" / "index.html")
                self.assertEqual(index.read_bytes(), b"fixture")
                with self.assertRaises(ValueError):
                    import_game(archive, data)

    def test_rejects_unsafe_paths(self):
        for name in ("../escape", "/absolute", "C:/bad", "js/NUL.js", "a\\b"):
            with self.subTest(name=name):
                with self.assertRaises(ValueError):
                    import_game(self.archive([name]), self.data)
                self.assertFalse((self.data / "game").exists())

    def test_rejects_missing_files_and_case_collisions(self):
        for names in (["index.html"], ["index.html", "INDEX.HTML"]):
            with self.subTest(names=names):
                with self.assertRaises(ValueError):
                    import_game(self.archive(names), self.data)
                self.assertEqual(os.listdir(self.data), [])
