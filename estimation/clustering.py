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


def scale(row):
    return load_clusters()["modele"][:-1].transform(np.array([row], dtype=float))[0]


@lru_cache(maxsize=1)
def describe_groups():
    """Centres, parts et bornes du modèle, pour le texte et la vue 3D."""
    artifact = load_clusters()
    pipeline, columns = artifact["modele"], artifact["colonnes"]
    kmeans = pipeline[-1]
    centres = pipeline[:-1].inverse_transform(kmeans.cluster_centers_)
    shares = np.bincount(kmeans.labels_, minlength=len(centres)) / len(kmeans.labels_)
    groups = [
        {
            "group": artifact["renumerotation"][label],
            "name": GROUP_NAMES[artifact["renumerotation"][label]],
            "share": round(100 * float(shares[label])),
            "position": [round(float(v), 4) for v in kmeans.cluster_centers_[label]],
            **{column: round(float(v), 2) for column, v in zip(columns, centres[label])},
        }
        for label in range(len(centres))
    ]
    return {
        "groups": sorted(groups, key=lambda group: group["group"]),
        "low": scale([artifact["bornes"][c][0] for c in columns]).round(4).tolist(),
        "high": scale([artifact["bornes"][c][1] for c in columns]).round(4).tolist(),
    }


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

    row = [features[column] for column in artifact["colonnes"]]
    label = int(artifact["modele"].predict(np.array([row], dtype=float))[0])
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
        "position": [round(float(v), 4) for v in scale(row)],
        **features,
    }
