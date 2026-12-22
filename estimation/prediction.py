import pickle
from functools import lru_cache

import numpy as np
import pandas as pd
from django.conf import settings
from sklearn.neighbors import NearestNeighbors


# Au-delà de cette distance (en écarts-types) de son 5e plus proche vecteur de
# support, un trajet ne ressemble plus à ceux que le SVR a appris. Environ 98 %
# des vecteurs de support sont plus proches que cela les uns des autres.
UNFAMILIAR_DISTANCE = 3.0

# Erreurs de modele_svr.pkl mesurées sur des courses de taxi jaune tirées au
# hasard de janvier à avril 2024. À mesurer de nouveau si le modèle change.
MEASURED = {
    "trips": 40_000,
    "mean_error": 2.06,
    "tolerance": 2,
    "within": 72.5,
    "short_error": 1.25,
    "long_error": 8.97,
}


@lru_cache(maxsize=1)
def load_model():
    with settings.SVR_MODEL_PATH.open("rb") as model_file:
        return pickle.load(model_file)


@lru_cache(maxsize=1)
def load_neighbours():
    return NearestNeighbors(n_neighbors=5).fit(load_model()["modele"][-1].support_vectors_)


def trip_features(values):
    distance, duration = float(values["distance"]), float(values["duration"])
    return {
        "trip_distance": distance,
        "trip_duration_min": duration,
        "vitesse_mph": distance * 60 / duration,
        "pickup_hour": values["hour"],
        "pickup_dayofweek": values["weekday"],
        "pickup_month": values["month"],
        "passenger_count": values["passengers"],
        "RatecodeID": values["rate"],
        "payment_type": values["payment"],
        "VendorID": values["vendor"],
        "pu_aeroport": int(values["airport_pickup"]),
        "do_aeroport": int(values["airport_dropoff"]),
    }


def predict_many(trips):
    artifact = load_model()
    rows = pd.DataFrame([trip_features(trip) for trip in trips]).loc[:, artifact["colonnes"]]
    return artifact["modele"].predict(rows)


def is_unfamiliar(values):
    artifact = load_model()
    row = pd.DataFrame([trip_features(values)]).loc[:, artifact["colonnes"]]
    distances, _ = load_neighbours().kneighbors(artifact["modele"][:-1].transform(row))
    return bool(distances[0, -1] > UNFAMILIAR_DISTANCE)


def estimate_trip(values):
    """Prix du trajet, puis prix à vitesse égale selon la distance et l’heure."""
    distance, duration = float(values["distance"]), float(values["duration"])
    longest = min(100, max(6, distance * 2))
    distances = np.linspace(longest / 32, longest, 32)
    trips = [values]
    trips += [{**values, "distance": d, "duration": d * duration / distance} for d in distances]
    trips += [{**values, "hour": hour} for hour in range(24)]
    prices = [round(float(price), 2) for price in predict_many(trips)]
    return {
        "fare": prices[0],
        "unfamiliar": is_unfamiliar(values),
        "curve": [[round(float(d), 3), price] for d, price in zip(distances, prices[1:33])],
        "hours": prices[33:],
    }
