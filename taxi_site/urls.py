from django.urls import path
from django.views.generic import TemplateView

from estimation.views import axis_detail, cluster, estimate, home


urlpatterns = [
    path("", home, name="home"),
    path("modeles/", TemplateView.as_view(template_name="estimation/catalog.html"), name="models"),
    path("modeles/<slug:slug>/", axis_detail, name="axis"),
    path("estimation/", estimate, name="estimate"),
    path("clustering/", cluster, name="cluster"),
]
