from django.urls import path
from django.views.generic import TemplateView

from estimation.catalogue import AXES
from estimation.views import axis_detail, cluster, estimate


urlpatterns = [
    path("", TemplateView.as_view(template_name="estimation/home.html",
                                  extra_context={"current": "home"}), name="home"),
    path("modeles/", TemplateView.as_view(template_name="estimation/catalog.html",
                                          extra_context={"axes": AXES}), name="models"),
    path("modeles/<slug:slug>/", axis_detail, name="axis"),
    path("estimation/", estimate, name="estimate"),
    path("clustering/", cluster, name="cluster"),
]

