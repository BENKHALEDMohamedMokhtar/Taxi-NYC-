import mimetypes
import os
from importlib.util import find_spec
from pathlib import Path

from django.core.management.utils import get_random_secret_key


BASE_DIR = Path(__file__).resolve().parent.parent
SECRET_KEY = os.environ.get("DJANGO_SECRET_KEY") or get_random_secret_key()
DEBUG = os.environ.get("DJANGO_DEBUG", "0") == "1"
# En ligne : DJANGO_ALLOWED_HOSTS="mon-site.fr,www.mon-site.fr"
ALLOWED_HOSTS = ["127.0.0.1", "localhost", "[::1]"] + [
    host.strip() for host in os.environ.get("DJANGO_ALLOWED_HOSTS", "").split(",") if host.strip()
]
ROOT_URLCONF = "taxi_site.urls"
WSGI_APPLICATION = "taxi_site.wsgi.application"

INSTALLED_APPS = ["django.contrib.staticfiles", "estimation"]
MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]
# WhiteNoise sert le CSS et les images quand DEBUG est désactivé. Le site
# démarre aussi sans lui, pour le développement local.
if find_spec("whitenoise"):
    MIDDLEWARE.insert(1, "whitenoise.middleware.WhiteNoiseMiddleware")
    WHITENOISE_USE_FINDERS = True

TEMPLATES = [{
    "BACKEND": "django.template.backends.django.DjangoTemplates",
    "APP_DIRS": True,
    "OPTIONS": {"context_processors": ["estimation.context.navigation"]},
}]

LANGUAGE_CODE = "fr"
TIME_ZONE = "America/New_York"
USE_TZ = True
STATIC_URL = "/static/"
SVR_MODEL_PATH = Path(os.environ.get("SVR_MODEL_PATH") or BASE_DIR / "modele_svr.pkl")
KMEANS_MODEL_PATH = Path(os.environ.get("KMEANS_MODEL_PATH") or BASE_DIR / "modele_kmeans.pkl")

# Le registre Windows associe parfois .js à text/plain, ce qui bloque les modules JavaScript.
mimetypes.add_type("text/javascript", ".js", True)
mimetypes.add_type("image/webp", ".webp", True)
mimetypes.add_type("font/woff2", ".woff2", True)
