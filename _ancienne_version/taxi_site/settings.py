import os
from pathlib import Path

from django.core.management.utils import get_random_secret_key


BASE_DIR = Path(__file__).resolve().parent.parent
SECRET_KEY = os.environ.get("DJANGO_SECRET_KEY") or get_random_secret_key()
DEBUG = os.environ.get("DJANGO_DEBUG", "0") == "1"
ALLOWED_HOSTS = ["127.0.0.1", "localhost", "[::1]"]
ROOT_URLCONF = "taxi_site.urls"
WSGI_APPLICATION = "taxi_site.wsgi.application"

INSTALLED_APPS = ["django.contrib.staticfiles", "estimation"]
MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]
TEMPLATES = [{
    "BACKEND": "django.template.backends.django.DjangoTemplates",
    "APP_DIRS": True,
}]

LANGUAGE_CODE = "fr"
TIME_ZONE = "America/New_York"
USE_TZ = True
STATIC_URL = "/static/"
SVR_MODEL_PATH = Path(os.environ.get("SVR_MODEL_PATH") or BASE_DIR / "modele_svr.pkl")
KMEANS_MODEL_PATH = Path(os.environ.get("KMEANS_MODEL_PATH") or BASE_DIR / "modele_kmeans.pkl")
