import pickle
from functools import lru_cache

import pandas as pd
from django.conf import settings


@lru_cache(maxsize=1)
def load_model():
    with settings.SVR_MODEL_PATH.open("rb") as model_file:
        return pickle.load(model_file)


def predict_fare(values):
    artifact = load_model()
    pickup = values["pickup"]
    features = {
        "trip_distance": float(values["distance"]),
        "trip_duration_min": float(values["duration"]),
        "vitesse_mph": float(values["speed"]),
        "pickup_hour": pickup.hour,
        "pickup_dayofweek": pickup.weekday(),
        "pickup_month": pickup.month,
        "passenger_count": values["passengers"],
        "RatecodeID": values["rate"],
        "payment_type": values["payment"],
        "VendorID": values["vendor"],
        "pu_aeroport": int(values["airport_pickup"]),
        "do_aeroport": int(values["airport_dropoff"]),
    }
    row = pd.DataFrame([features]).loc[:, artifact["colonnes"]]
    return float(artifact["modele"].predict(row)[0])
