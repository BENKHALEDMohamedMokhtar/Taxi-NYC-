import os
import subprocess
import sys
from pathlib import Path


PORT = "8018"
VENV = Path(__file__).resolve().parent / ".venv"
VENV_PYTHON = VENV / ("Scripts/python.exe" if os.name == "nt" else "bin/python")


def main():
    # Les modèles ont besoin des bibliothèques de .venv : si une autre version
    # de Python lance ce fichier, la commande repart avec celle du projet.
    if VENV_PYTHON.exists() and not os.path.samefile(sys.prefix, VENV):
        try:
            return subprocess.call([str(VENV_PYTHON), *sys.argv])
        except KeyboardInterrupt:
            return 0

    os.environ.setdefault("DJANGO_SETTINGS_MODULE", "taxi_site.settings")
    if "runserver" in sys.argv[1:2]:
        os.environ.setdefault("DJANGO_DEBUG", "1")
    try:
        from django.core.management import execute_from_command_line
        from django.core.management.commands.runserver import Command as RunServer
    except ModuleNotFoundError:
        return "Django est introuvable. Crée l’environnement Python en suivant README.md."
    RunServer.default_port = PORT
    execute_from_command_line(sys.argv)


if __name__ == "__main__":
    sys.exit(main())
