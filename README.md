# Taxi NYC

Le site Django propose deux outils. La page `/estimation/` estime le montant d’une course avec le SVR. La page `/clustering/` utilise K-means pour classer une course terminée. L’accueil fait visiter New York en taxi, puis présente les axes. Le menu Modèles ouvre `/modeles/`, où chaque axe a sa page, par exemple `/modeles/finance/`. Place `modele_svr.pkl` et `modele_kmeans.pkl` à côté de `manage.py`.

## Lancer en local

Dans PowerShell, depuis le dossier qui contient `manage.py`, crée l’environnement Python 3.13 et installe les dépendances avec `uv`.

```powershell
uv venv --python 3.13
uv pip install -r requirements.txt
```

Lance ensuite le site, puis ouvre [Taxi NYC](http://127.0.0.1:8018/). Ctrl + C arrête le serveur.

```powershell
py manage.py runserver
```

Sur Mac ou Linux, écris `python3` au lieu de `py`. Tu n’as pas besoin d’activer `.venv` : `manage.py` l’utilise tout seul. Il choisit aussi le port 8018, pour laisser le port 8000 à un autre site. Pour en prendre un autre, ajoute son numéro, par exemple `py manage.py runserver 8020`.

Pour vérifier que tout marche après une modification, lance `py manage.py test`.

## Fiabilité affichée par le site

- Le formulaire ne propose que les mois, tarifs et paiements présents dans les données d’entraînement.
- Un trajet trop éloigné de ceux que le SVR a appris reçoit l’avertissement « Prix peu fiable ». Le seuil est `UNFAMILIAR_DISTANCE`, dans `estimation/prediction.py`.
- « 72,5 % des prix à 2 $ près » et « 2,06 $ d’erreur moyenne » ont été mesurés en décembre 2026 avec `modele_svr.pkl` sur 40 000 courses de taxi jaune tirées au hasard dans les fichiers publics de la ville de New York, de janvier à avril 2024. Le R² est de 0,962. Une petite partie de ces courses (moins de 1 %) a pu servir à l’entraînement. Ces chiffres sont écrits dans `MEASURED`, dans `estimation/prediction.py`.

## Remplacer un modèle

Remplace le fichier `.pkl` en gardant la même structure (`modele`, `colonnes`, et `renumerotation` et `bornes` pour K-means). Après un nouveau SVR, mesure de nouveau ses erreurs, mets `MEASURED` à jour, et recrée le nuage 3D de l’accueil avec `py manage.py generer_nuage`.

## Ajouter un axe au catalogue

1. Crée la vue de ton modèle et déclare sa route avec un nom unique dans `taxi_site/urls.py`.
2. Dans `estimation/catalogue.py`, ajoute à la liste `AXES` un dictionnaire sur le modèle de Finance. Choisis un `slug` unique ainsi qu’un `titre` et une `description`.
3. Pour chaque entrée de `modeles`, renseigne `url` avec le nom de la route Django, puis `nom`, `type`, `titre` et `description`. Le champ facultatif `visuel` accepte `courbe` ou `groupes`. Ces dessins sont illustratifs.
4. Relance le serveur. L’axe apparaît tout seul sur l’accueil et dans `/modeles/`. Vérifie que son bouton ouvre ton outil.

Pour un panneau sur mesure, comme ceux de Finance, crée un gabarit et donne son chemin dans le champ facultatif `panneau`. S’il a besoin de données, ajoute une fonction à `PANELS`, dans `estimation/views.py`.

## Animations

Le code est dans `estimation/static/estimation/`. GSAP et three.js sont dans `vendor/`, donc le site marche sans connexion. Si le système demande moins d’animations, l’accueil passe à une version statique.

| Fichier | Rôle |
| --- | --- |
| `bar.js` | Barre du haut |
| `home.js` | Défilement et compteur de l’accueil |
| `catalog.js` | Panneaux de l’axe Finance |
| `ride.js` | Trajet illustré en 2D |
| `cloud.js` | Trajets réels en 3D |
| `tool-svr.js` | Compteur, courbe et reçu |
| `tool-kmeans.js`, `groups3d.js` | Groupes en 3D |

## Mettre en ligne

Définis `DJANGO_SECRET_KEY` et `DJANGO_ALLOWED_HOSTS` (par exemple `mon-site.fr`), et lance le site avec `taxi_site/wsgi.py`, sans définir `DJANGO_DEBUG`. WhiteNoise, installé avec `requirements.txt`, sert alors le CSS et les images.
