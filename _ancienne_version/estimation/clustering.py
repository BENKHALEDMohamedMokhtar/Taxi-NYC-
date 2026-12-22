import pickle
from functools import lru_cache

import numpy as np
from django.conf import settings


GROUP_NAMES = {
    1: "Courses urbaines lentes",
    2: "Courses courtes de quartier",
    3: "Courses longues et rapides",
}


@lru_cache(maxsize=1)
def load_clusters():
    with settings.KMEANS_MODEL_PATH.open("rb") as model_file:
        return pickle.load(model_file)


def classify_trip(values):
    artifact = load_clusters()
    distance = float(values["distance"])
    duration = float(values["duration"])
    revenue = float(values["fare"] + (values["extra"] or 0) + (values["tip"] or 0))
    features = {
        "revenu_par_minute": revenue / duration,
        "revenu_par_mile": revenue / distance,
        "vitesse_mph": distance / (duration / 60),
    }

    row = np.array([[features[column] for column in artifact["colonnes"]]], dtype=float)
    label = int(artifact["modele"].predict(row)[0])
    group = artifact["renumerotation"][label]
    out_of_bounds = any(
        not lower <= features[column] <= upper
        for column, (lower, upper) in artifact["bornes"].items()
    )
    return {
        "group": group,
        "name": GROUP_NAMES[group],
        "revenue": revenue,
        "out_of_bounds": out_of_bounds,
        **features,
    }
