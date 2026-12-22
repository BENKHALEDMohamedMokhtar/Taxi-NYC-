"""Recrée le nuage 3D de l’accueil à partir des vecteurs de support du SVR."""

from pathlib import Path

import numpy as np
import pandas as pd
from django.core.management.base import BaseCommand

from estimation.prediction import load_model


class Command(BaseCommand):
    help = "À relancer après avoir remplacé modele_svr.pkl."

    def handle(self, *args, **options):
        artifact = load_model()
        scaler, svr = artifact["modele"][0], artifact["modele"][-1]
        rng = np.random.default_rng(42)
        chosen = rng.permutation(len(svr.support_vectors_))[:16000]
        vectors = svr.support_vectors_[chosen]
        trips = pd.DataFrame(scaler.inverse_transform(vectors), columns=artifact["colonnes"])
        trips["prix"] = svr.predict(vectors)
        trips = trips[
            (trips.trip_distance <= 30) & (trips.trip_duration_min <= 90)
            & trips.prix.between(0, 160)
        ].head(14000)
        data = np.column_stack([
            trips.trip_distance * 100, trips.trip_duration_min * 100,
            trips.pickup_hour, trips.prix * 100,
        ]).round().astype("<u2")
        target = Path(__file__).resolve().parents[2] / "static/estimation/trips.bin"
        target.write_bytes(data.tobytes())
        self.stdout.write(f"{len(data)} courses écrites dans {target}")
        self.stdout.write(f"Courses par heure : {np.bincount(data[:, 2], minlength=24).tolist()}")
