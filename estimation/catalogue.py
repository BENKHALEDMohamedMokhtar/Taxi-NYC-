"""Chaque axe publié possède un identifiant unique et une liste de modèles."""

AXES = [
    {
        "slug": "finance",
        "titre": "Finance",
        "description": "Explore le prix des trajets et les revenus des chauffeurs de taxis jaunes.",
        "modeles": [
            {
                "url": "estimate",
                "nom": "SVR",
                "type": "Régression",
                "titre": "Estimation du prix",
                "description": "Estime le montant total d’une course à partir de la distance, de la durée et des conditions du trajet.",
                "visuel": "courbe",
                "panneau": "estimation/panneau_prix.html",
            },
            {
                "url": "cluster",
                "nom": "K-means",
                "type": "Clustering",
                "titre": "Profils de courses",
                "description": "Identifie le profil d’une course terminée selon sa vitesse et les revenus par minute et par mile.",
                "visuel": "groupes",
                "panneau": "estimation/panneau_profils.html",
            },
        ],
    },
]

