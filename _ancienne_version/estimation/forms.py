from django import forms


class TripForm(forms.Form):
    distance = forms.DecimalField(
        label="Distance",
        min_value=0.01,
        max_value=100,
        decimal_places=2,
        widget=forms.NumberInput(attrs={"placeholder": "Ex. 1,5"}),
    )
    duration = forms.DecimalField(
        label="Durée",
        min_value=1,
        max_value=180,
        decimal_places=2,
        widget=forms.NumberInput(attrs={"placeholder": "Ex. 10"}),
    )
    pickup = forms.DateTimeField(
        label="Départ (heure de New York)",
        widget=forms.DateTimeInput(
            format="%Y-%m-%dT%H:%M", attrs={"type": "datetime-local"}
        ),
    )
    passengers = forms.IntegerField(label="Passagers", min_value=1, max_value=9, initial=1)
    rate = forms.TypedChoiceField(
        label="Type de tarif",
        coerce=int,
        initial=1,
        choices=[
            (1, "Standard"), (2, "Forfait JFK"), (3, "Newark"),
            (4, "Nassau ou Westchester"), (5, "Tarif négocié"), (6, "Course groupée"),
        ],
    )
    payment = forms.TypedChoiceField(
        label="Mode de paiement",
        coerce=int,
        initial=1,
        choices=[(1, "Carte"), (2, "Espèces"), (3, "Sans frais"), (4, "Litige")],
    )
    vendor = forms.TypedChoiceField(
        label="Fournisseur du compteur",
        coerce=int,
        initial=2,
        choices=[(1, "Creative Mobile Technologies"), (2, "Curb Mobility")],
    )
    airport_pickup = forms.BooleanField(label="Départ à l’aéroport", required=False)
    airport_dropoff = forms.BooleanField(label="Arrivée à l’aéroport", required=False)

    def clean(self):
        values = super().clean()
        distance = values.get("distance")
        duration = values.get("duration")
        if distance is not None and duration is not None:
            speed = distance * 60 / duration
            if speed > 80:
                self.add_error(
                    "duration",
                    "Cette distance et cette durée impliquent une vitesse supérieure à 80 mi/h.",
                )
            else:
                values["speed"] = speed
        return values


class ClusterForm(forms.Form):
    distance = forms.DecimalField(
        label="Distance", min_value=0.01, max_value=100, decimal_places=2, max_digits=5,
    )
    duration = forms.DecimalField(
        label="Durée", min_value=1, max_value=180, decimal_places=2, max_digits=5,
    )
    fare = forms.DecimalField(
        label="Tarif de base", min_value=0.01, decimal_places=2, max_digits=6,
    )
    extra = forms.DecimalField(
        label="Suppléments", min_value=0, decimal_places=2, max_digits=6, required=False,
    )
    tip = forms.DecimalField(
        label="Pourboire", min_value=0, decimal_places=2, max_digits=6, required=False,
    )

    def clean(self):
        values = super().clean()
        distance = values.get("distance")
        duration = values.get("duration")
        if distance is not None and duration is not None and distance * 60 / duration > 80:
            self.add_error(
                "duration",
                "Cette distance et cette durée impliquent une vitesse supérieure à 80 mi/h.",
            )
        return values
