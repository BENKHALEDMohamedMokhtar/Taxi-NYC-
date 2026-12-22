import logging
from functools import lru_cache

from django.http import Http404, JsonResponse
from django.shortcuts import render
from django.views.decorators.http import require_http_methods

from .catalogue import AXES
from .clustering import classify_trip, describe_groups
from .forms import ClusterForm, TripForm
from .prediction import MEASURED, estimate_trip, predict_many


logger = logging.getLogger(__name__)
MODEL_ERRORS = (OSError, ValueError, TypeError, ImportError, KeyError, EOFError, AttributeError)
MODEL_MESSAGE = "Le modèle est indisponible. Vérifie que son fichier .pkl est à côté de manage.py."

TRIP = {
    "distance": 1.5, "duration": 10, "month": 3, "weekday": 2, "hour": 14,
    "passengers": 1, "rate": 1, "payment": 1, "vendor": 2,
}
FINISHED_TRIP = {"distance": 1.9, "duration": 13, "fare": 15, "extra": 0.5, "tip": 2.3}

# Course de l’accueil et de l’axe Finance : le compteur affiche les vraies prédictions du SVR.
RIDE_MILES, RIDE_MINUTES = 6, 27


@lru_cache(maxsize=1)
def ride_prices():
    base = {**TRIP, "hour": 18, "airport_pickup": False, "airport_dropoff": False}
    steps = 60
    trips = [
        {**base, "distance": RIDE_MILES * i / steps, "duration": RIDE_MINUTES * i / steps}
        for i in range(1, steps + 1)
    ]
    compared = [{**base, "distance": 3, "duration": minutes} for minutes in (10, 30)]
    prices = [round(float(price), 2) for price in predict_many(trips + compared)]
    return {
        "miles": RIDE_MILES, "minutes": RIDE_MINUTES, "prices": prices[:steps],
        "final": prices[steps - 1], "fast": prices[steps], "slow": prices[steps + 1],
    }


def optional(load):
    """Donne None si un modèle manque : la page s’affiche alors sans lui."""
    try:
        return load()
    except MODEL_ERRORS:
        logger.exception("Page affichée sans l’un des modèles")


def home(request):
    return render(request, "estimation/home.html", {"current": "home", "ride": optional(ride_prices)})


def run_tool(request, form_class, defaults, compute, template, extra):
    """Affiche un outil. Répond en JSON quand la page demande un calcul en direct."""
    if request.method == "POST":
        form = form_class(request.POST)
    else:
        form = form_class({**defaults, **request.GET.dict()})
        if not form.is_valid():
            form = form_class(defaults)
    result = error = None
    status = 200
    if form.is_valid():
        try:
            result = compute(form.cleaned_data)
        except MODEL_ERRORS:
            logger.exception("Calcul impossible")
            error, status = MODEL_MESSAGE, 503

    if request.headers.get("Accept") == "application/json":
        if form.errors:
            return JsonResponse({"errors": form.errors}, status=422)
        return JsonResponse(result if result else {"error": error}, status=status)

    context = {"form": form, "result": result, "model_error": error}
    if not error:
        try:
            context.update(extra())
        except MODEL_ERRORS:
            logger.exception("Description du modèle impossible")
    return render(request, template, context, status=status)


@require_http_methods(["GET", "POST"])
def estimate(request):
    return run_tool(request, TripForm, TRIP, estimate_trip, "estimation/estimate.html",
                    lambda: {"measured": MEASURED})


@require_http_methods(["GET", "POST"])
def cluster(request):
    return run_tool(request, ClusterForm, FINISHED_TRIP, classify_trip, "estimation/clustering.html",
                    lambda: {"space": describe_groups()})


def finance_panels():
    return {
        "measured": MEASURED,
        "ride": optional(ride_prices),
        "groups": optional(lambda: describe_groups()["groups"]),
    }


# Données des panneaux, pour les axes dont les modèles ont un « panneau ».
PANELS = {"finance": finance_panels}


def axis_detail(request, slug):
    for axis in AXES:
        if axis["slug"] == slug:
            data = PANELS[slug]() if slug in PANELS else {}
            return render(request, "estimation/catalog.html", {"axe": axis, **data})
    raise Http404("Axe inconnu")
