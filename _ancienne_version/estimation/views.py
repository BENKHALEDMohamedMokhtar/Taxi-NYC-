import logging
from datetime import datetime

from django.http import Http404
from django.shortcuts import render
from django.views.decorators.http import require_http_methods

from .catalogue import AXES
from .clustering import classify_trip
from .forms import ClusterForm, TripForm
from .prediction import predict_fare


logger = logging.getLogger(__name__)
EXAMPLE = {"distance": 1.5, "duration": 10, "pickup": datetime(2024, 3, 6, 14)}
CLUSTER_EXAMPLE = {"distance": 1.9, "duration": 13, "fare": 15, "extra": 0.5, "tip": 2.3}


@require_http_methods(["GET", "POST"])
def estimate(request):
    context = {"svr": True}
    status = 200
    if request.method == "POST":
        form = TripForm(request.POST)
        if form.is_valid():
            try:
                context["fare"] = predict_fare(form.cleaned_data)
            except (OSError, ValueError, TypeError, ImportError, KeyError, EOFError):
                logger.exception("Impossible de calculer une estimation du trajet")
                context["model_error"] = "Le modèle est indisponible pour le moment."
                status = 503
    else:
        initial = EXAMPLE if request.GET.get("exemple") == "1" else None
        form = TripForm(initial=initial)
    context["form"] = form
    return render(request, "estimation/index.html", context, status=status)


@require_http_methods(["GET", "POST"])
def cluster(request):
    context = {}
    status = 200
    if request.method == "POST":
        form = ClusterForm(request.POST)
        if form.is_valid():
            try:
                context["result"] = classify_trip(form.cleaned_data)
            except (OSError, ValueError, TypeError, ImportError, KeyError, EOFError):
                logger.exception("Impossible de déterminer le groupe de la course")
                context["model_error"] = "Le modèle est indisponible pour le moment."
                status = 503
    else:
        initial = CLUSTER_EXAMPLE if request.GET.get("exemple") == "1" else None
        form = ClusterForm(initial=initial)
    context["form"] = form
    return render(request, "estimation/clustering.html", context, status=status)


def axis_detail(request, slug):
    for axis in AXES:
        if axis["slug"] == slug:
            return render(request, "estimation/catalog.html", {"axe": axis})
    raise Http404("Axe inconnu")

