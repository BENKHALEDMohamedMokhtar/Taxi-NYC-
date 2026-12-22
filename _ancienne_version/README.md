# Taxi NYC

Le site Django propose deux outils. Sur l’accueil, le seul accès au catalogue est le lien Modèles de la barre de navigation. Le menu Modèles ouvre `/modeles/`, puis chaque axe dispose d’une page, par exemple `/modeles/finance/`. La page /estimation/ estime le montant d’une course avec le SVR. La page `/clustering/` utilise K-means pour classer une course terminée. Place `modele_svr.pkl` et `modele_kmeans.pkl` à côté de `manage.py`.

## Lancer en local

Dans PowerShell, depuis le dossier qui contient `manage.py`, crée l’environnement Python 3.13 et installe les dépendances avec `uv`.

```powershell
uv venv --python 3.13
uv pip install -r requirements.txt
```

Double-clique sur `demarrer.cmd` puis ouvre [Taxi NYC](http://127.0.0.1:8000/). Pour lancer le même serveur depuis PowerShell, utilise ces commandes.

```powershell
$env:DJANGO_DEBUG = "1"
.\.venv\Scripts\python.exe manage.py runserver
```

**Charger un exemple** remplit le formulaire de la page active. Les deux outils utilisent les miles et les minutes. La page SVR utilise aussi l’heure locale de New York. La page K-means calcule le revenu du chauffeur à partir du tarif de base, des suppléments et du pourboire.

## Ajouter un axe au catalogue

1. Crée la vue de ton modèle et déclare sa route avec un nom unique dans `taxi_site/urls.py`.
2. Dans `estimation/catalogue.py`, ajoute à la liste `AXES` un dictionnaire sur le modèle de Finance. Choisis un `slug` unique ainsi qu’un `titre` et une `description`.
3. Pour chaque entrée de `modeles`, renseigne `url` avec le nom de la route Django, puis `nom`, `type`, `titre` et `description`. Le champ facultatif `visuel` accepte `courbe` ou `groupes`. Ces dessins sont illustratifs.
4. Relance le serveur et vérifie que la carte ouvre ton outil. Le nombre de modèles et les numéros des axes sont automatiques.

Si le port 8000 est occupé, utilise `$env:DJANGO_DEBUG = "1"` puis `.\.venv\Scripts\python.exe manage.py runserver 127.0.0.1:8017` et ouvre http://127.0.0.1:8017/.


