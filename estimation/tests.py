from unittest.mock import patch

from django.test import SimpleTestCase
from django.urls import reverse

from .catalogue import AXES
from .views import FINISHED_TRIP, TRIP


class ToolTests(SimpleTestCase):
    def live(self, name, data):
        return self.client.post(reverse(name), data, headers={"accept": "application/json"})

    def test_pages_open(self):
        urls = [reverse(name) for name in ("home", "models", "estimate", "cluster")]
        for url in urls + [reverse("axis", args=["finance"])]:
            self.assertEqual(self.client.get(url).status_code, 200, url)

    def test_home_lists_axes_not_models(self):
        page = self.client.get(reverse("home")).content.decode().split("<main")[1]
        for axis in AXES:
            self.assertIn(reverse("axis", args=[axis["slug"]]), page)
            for model in axis["modeles"]:
                self.assertNotIn(f'href="{reverse(model["url"])}"', page)

    def test_bar_opens_the_axes_page(self):
        for name in ("home", "models", "estimate", "cluster"):
            bar = self.client.get(reverse(name)).content.decode().split("</header>")[0]
            self.assertIn(f'href="{reverse("models")}"', bar)

    def test_finance_panels(self):
        page = self.client.get(reverse("axis", args=["finance"])).content.decode()
        for text in ('id="taste"', 'class="shares"', 'href="/estimation/"', 'href="/clustering/"'):
            self.assertIn(text, page)

    def test_axis_without_custom_panel(self):
        model = {"url": "cluster", "nom": "Test", "type": "Essai", "titre": "Titre", "description": "Texte"}
        axis = {"slug": "essai", "titre": "Essai", "description": "Texte", "modeles": [model]}
        axes = [*AXES, axis]
        with patch("estimation.views.AXES", axes), patch("estimation.context.AXES", axes):
            self.assertContains(self.client.get(reverse("home")), "1 modèle<")
            self.assertContains(self.client.get(reverse("axis", args=["essai"])), "Tester le Test")

    def test_example_price(self):
        self.assertAlmostEqual(self.live("estimate", TRIP).json()["fare"], 19.01, places=2)

    def test_smallest_distance_is_accepted(self):
        response = self.live("estimate", {**TRIP, "distance": "0.01", "duration": 1})
        self.assertEqual(response.status_code, 200)

    def test_months_outside_training_are_refused(self):
        response = self.live("estimate", {**TRIP, "month": 12})
        self.assertIn("month", response.json()["errors"])

    def test_unusual_trips_are_flagged(self):
        self.assertFalse(self.live("estimate", TRIP).json()["unfamiliar"])
        long_trip = {**TRIP, "distance": 100, "duration": 120}
        self.assertTrue(self.live("estimate", long_trip).json()["unfamiliar"])

    def test_impossible_speed_is_refused(self):
        for name, trip in (("estimate", TRIP), ("cluster", FINISHED_TRIP)):
            response = self.live(name, {**trip, "distance": 20, "duration": 5})
            self.assertIn("duration", response.json()["errors"])

    def test_example_group(self):
        self.assertEqual(self.live("cluster", FINISHED_TRIP).json()["group"], 1)
