from decimal import Decimal

from django import forms


MAX_SPEED = 80


class SpeedCheckMixin:
    def clean(self):
        values = super().clean()
        distance, duration = values.get("distance"), values.get("duration")
        if distance is not None and duration is not None:
            speed = distance * 60 / duration
            if speed > MAX_SPEED:
                self.add_error(
                    "duration",
                    f"Il faudrait rouler à {speed:.0f} mi/h. Allonge la durée ou réduis la distance.",
                )
        return values


def distance_field():
    return forms.DecimalField(
        label="Distance", min_value=Decimal("0.01"), max_value=100, decimal_places=2,
    )


def duration_field():
    return forms.DecimalField(label="Durée", min_value=1, max_value=180, decimal_places=2)


def choice_field(label, choices):
    return forms.TypedChoiceField(label=label, coerce=int, choices=choices, widget=forms.RadioSelect)


class TripForm(SpeedCheckMixin, forms.Form):
    """Ne propose que les valeurs présentes dans les données d’entraînement."""

    distance = distance_field()
    duration = duration_field()
    month = choice_field("Mois", [(1, "Janvier"), (2, "Février"), (3, "Mars"), (4, "Avril")])
    weekday = choice_field("Jour", [
        (0, "Lun"), (1, "Mar"), (2, "Mer"), (3, "Jeu"), (4, "Ven"), (5, "Sam"), (6, "Dim"),
    ])
    hour = forms.IntegerField(label="Heure de départ", min_value=0, max_value=23)
    passengers = choice_field("Passagers", [(n, str(n)) for n in range(1, 7)])
    rate = choice_field("Type de tarif", [
        (1, "Standard"), (2, "Forfait JFK"), (3, "Newark"),
        (4, "Nassau ou Westchester"), (5, "Négocié"),
    ])
    payment = choice_field("Paiement", [
        (1, "Carte"), (2, "Espèces"), (3, "Sans frais"), (4, "Litige"),
    ])
    vendor = choice_field("Fournisseur du compteur", [
        (1, "Creative Mobile"), (2, "Curb Mobility"),
    ])
    airport_pickup = forms.BooleanField(label="Départ d’un aéroport", required=False)
    airport_dropoff = forms.BooleanField(label="Arrivée à un aéroport", required=False)


class ClusterForm(SpeedCheckMixin, forms.Form):
    distance = distance_field()
    duration = duration_field()
    fare = forms.DecimalField(
        label="Tarif de base", min_value=Decimal("0.01"), decimal_places=2, max_digits=6,
    )
    extra = forms.DecimalField(
        label="Suppléments", min_value=0, decimal_places=2, max_digits=6, required=False,
    )
    tip = forms.DecimalField(
        label="Pourboire", min_value=0, decimal_places=2, max_digits=6, required=False,
    )
