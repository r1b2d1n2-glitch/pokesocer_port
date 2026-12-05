"""Install and open a user-provided PokéSoccer ZIP in an isolated browser profile."""

import argparse
import os
from pathlib import Path, PurePosixPath
import re
import shutil
import stat
import subprocess
import sys
import tempfile
import zipfile


def data_dir():
    if sys.platform == "win32":
        return Path(os.environ.get("LOCALAPPDATA", Path.home() / "AppData" / "Local")) / "PokeSoccerLauncher"
    if sys.platform == "darwin":
        return Path.home() / "Library" / "Application Support" / "PokeSoccerLauncher"
    return Path(os.environ.get("XDG_DATA_HOME", Path.home() / ".local" / "share")) / "pokessocer-launcher"


def find_browser(explicit):
    if explicit:
        return explicit
    candidates = [
        "google-chrome", "google-chrome-stable", "chromium", "chromium-browser",
        "brave-browser", "microsoft-edge",
        "/opt/google/chrome/chrome",
        "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
        "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
    ]
    if sys.platform == "win32":
        for key in ("PROGRAMFILES", "PROGRAMFILES(X86)", "LOCALAPPDATA"):
            if key in os.environ:
                base = Path(os.environ[key])
                candidates.extend(
                    str(base / exe) for exe in (
                        "Google/Chrome/Application/chrome.exe",
                        "Microsoft/Edge/Application/msedge.exe",
                    )
                )
    for candidate in candidates:
        detected = shutil.which(candidate)
        if detected:
            return detected
    raise ValueError("No encontré Chrome, Chromium, Brave ni Edge. Usa --browser para indicar el ejecutable.")


def import_game(archive, root):
    root.mkdir(parents=True, exist_ok=True)
    target = root / "game"
    if target.exists():
        raise ValueError("Ya hay un juego importado en esta carpeta. Usa --data-dir para probar otro ZIP.")
    with tempfile.TemporaryDirectory(dir=root) as temporary:
        staging = Path(temporary)
        with zipfile.ZipFile(archive) as source:
            entries = source.infolist()
            if len(entries) > 25000 or sum(item.file_size for item in entries) > 512 * 1024**2:
                raise ValueError("El ZIP supera el límite de importación.")
            seen = set()
            for item in entries:
                name = item.orig_filename
                parts = name.rstrip("/").split("/")
                path = PurePosixPath(name)
                mode = stat.S_IFMT(item.external_attr >> 16)
                if (path.is_absolute() or mode not in (0, stat.S_IFREG, stat.S_IFDIR)
                        or any(part in ("", ".", "..") or part[-1] in ". "
                               or re.search(r'[\\:*?"<>|\x00-\x1f]', part)
                               or re.fullmatch(r'(?:con|prn|aux|nul|com[0-9¹²³]|lpt[0-9¹²³])(?:\..*)?',
                                               part, re.IGNORECASE) for part in parts)):
                    raise ValueError(f"El ZIP contiene una ruta no admitida: {name!r}")
                locator = str(path).casefold()
                if locator in seen:
                    raise ValueError(f"El ZIP contiene una ruta duplicada: {name!r}")
                seen.add(locator)
            source.extractall(staging)
        game = staging
        if not (game / "index.html").is_file():
            children = list(staging.iterdir())
            if len(children) == 1 and children[0].is_dir():
                game = children[0]
        if not all((game / name).is_file()
                   for name in ("index.html", "js/boot.js", "js/version.js", "css/style.css")):
            raise ValueError("El ZIP no tiene la estructura del juego descargable.")
        if game == staging:
            # Move only the inner directory so TemporaryDirectory can clean up normally.
            bundled = Path(tempfile.mkdtemp(dir=staging))
            for child in list(staging.iterdir()):
                if child != bundled:
                    child.rename(bundled / child.name)
            game = bundled
        game.rename(target)
    return target / "index.html"


def launch_external(arguments, *, wait=False, **options):
    env = os.environ.copy()
    if getattr(sys, "frozen", False) and sys.platform.startswith("linux"):
        original = env.pop("LD_LIBRARY_PATH_ORIG", None)
        if original is None:
            env.pop("LD_LIBRARY_PATH", None)
        else:
            env["LD_LIBRARY_PATH"] = original
    return (subprocess.run if wait else subprocess.Popen)(arguments, env=env, **options)


def open_game(root, browser=None):
    game = root / "game" / "index.html"
    if not game.is_file():
        raise ValueError("Primero importa tu ZIP.")
    launch_external([
        find_browser(browser),
        f"--user-data-dir={root / 'browser-profile'}",
        "--no-first-run",
        f"--app={game.as_uri()}",
    ])


def graphical_launch(root, browser=None):
    if sys.platform.startswith("linux") and shutil.which("kdialog"):
        try:
            if not (root / "game" / "index.html").is_file():
                picked = launch_external(
                    ["kdialog", "--title", "PokéSoccer · Importar copia local",
                     "--getopenfilename", str(Path.home()), "*.zip|Archivos ZIP"],
                    capture_output=True, text=True, check=False, wait=True,
                )
                if picked.returncode != 0:
                    return 0
                import_game(Path(picked.stdout.strip()), root)
            open_game(root, browser)
            return 0
        except (OSError, ValueError, RuntimeError, zipfile.BadZipFile) as error:
            launch_external(["kdialog", "--error", str(error)], check=False, wait=True)
            return 1
    try:
        import tkinter as tk
        from tkinter import filedialog, messagebox
    except ImportError as error:
        print(f"No se pudo abrir la ventana. Usa los comandos importar y jugar: {error}",
              file=sys.stderr)
        return 1
    try:
        window = tk.Tk()
    except tk.TclError as error:
        print(f"No se pudo abrir la ventana: {error}", file=sys.stderr)
        return 1
    window.withdraw()
    try:
        if not (root / "game" / "index.html").is_file():
            selected = filedialog.askopenfilename(
                parent=window, title="Importar tu ZIP de PokéSoccer",
                filetypes=[("Archivos ZIP", "*.zip")],
            )
            if not selected:
                return 0
            import_game(Path(selected), root)
        open_game(root, browser)
        return 0
    except (OSError, ValueError, RuntimeError, zipfile.BadZipFile) as error:
        messagebox.showerror("PokéSoccer", str(error), parent=window)
        return 1
    finally:
        window.destroy()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--data-dir", type=Path, default=data_dir(), help="Carpeta de datos del lanzador")
    parser.add_argument("--browser", help="Ruta al navegador compatible")
    commands = parser.add_subparsers(dest="command")
    importer = commands.add_parser("importar", help="Importa tu ZIP local")
    importer.add_argument("zip", type=Path)
    commands.add_parser("jugar", help="Abre el juego importado")
    args = parser.parse_args()
    root = args.data_dir.expanduser().resolve()
    try:
        if args.command == "importar":
            print(import_game(args.zip, root))
            return 0
        if args.command is None:
            return graphical_launch(root, args.browser)
        open_game(root, args.browser)
    except (OSError, ValueError, RuntimeError, zipfile.BadZipFile) as error:
        print(f"Error: {error}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
