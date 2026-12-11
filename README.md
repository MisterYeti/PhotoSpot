# PhotoSpot 📸

PWA perso pour trouver les cabines photo **fun** (argentiques, rétro, studios self-photo, stickers…)
autour de nous — pas les cabines photo d'identité. Rétro & pellicule, installable sur iPhone.

## Fonctionnalités
- Carte interactive (Leaflet + OSM, look sépia), position en temps réel, « la plus proche »
- Liste triée par distance, recherche (sans accents), filtres : type, à faire / faites, favoris, rayon
- Fiche : itinéraire Apple Plans, favori, « fait » avec date + note ⭐ + mémo
- Ajout de spots à la main (adresse autocomplétée ou « ici »)
- « Nous » : compteurs, carnet de souvenirs, export / import (fusion) pour synchroniser les 2 téléphones
- Hors ligne : app + liste en cache, tuiles déjà vues en cache

## Commandes
```bash
npm install
npm run dev        # http://localhost:5173 (aussi accessible depuis l'iPhone sur le même Wi-Fi)
npm test           # vitest
npm run data       # régénère public/data/booths.json (OSM + data/curated.json)
npm run data -- --offline   # idem, depuis le cache OSM versionné
npm run icons      # régénère les PNG depuis public/favicon.svg (macOS)
npm run build      # build de prod dans dist/
```

## Architecture
```
src/
  domain/      Modèle pur (PhotoBooth, UserData) — partagé avec scripts/
  data/        Repository pattern : StaticBoothRepository (JSON), IndexedDbUserDataRepository, backup (export/import/fusion)
  services/    GeolocationService (Observer sur watchPosition), Geocoder (interface + BAN), geo (haversine, itinéraire)
  filters/     Specification pattern : prédicats composables + FilterState sérialisable
  store/       Zustand vanilla, dépendances injectées (createAppStore(deps)) → testable sans navigateur
  features/    UI par feature : map, list, detail, add, settings, filters
  ui/          Composants partagés (Icon, KindBadge, StarRating)
  main.tsx     Composition root : seul endroit qui instancie les implémentations concrètes
scripts/
  sources/     Adapter pattern : une BoothSource par source (OsmSource, CuratedSource)
  osmClassifier.ts  Whitelist (OSM ≈ 95 % de Photomaton d'identité)
  merge.ts     Dédoublonnage (distance + nom), priorité curated > osm
  build-dataset.ts  Orchestration → public/data/booths.json
```

### Données
- **OpenStreetMap** (`amenity=photo_booth`) : seulement les cabines identifiées comme fun (liste blanche dans `scripts/sources/osmClassifier.ts`).
- **`data/curated.json`** : liste vérifiée à la main (sites d'opérateurs, presse). Chaque entrée exige au moins une URL source.
- **Vos ajouts** : stockés dans IndexedDB sur le téléphone.

Ajouter une cabine pour tout le monde = l'ajouter dans `data/curated.json` puis `npm run data`.

## Hébergement (GitHub Pages, gratuit)
App : **https://misteryeti.github.io/photospot/**

`.github/workflows/deploy.yml` déploie à chaque push sur `main`, et chaque lundi rafraîchit les données OSM
avant de redéployer (déclenchable à la main : onglet Actions → Run workflow).

Sur iPhone : ouvrir l'URL dans **Safari** → Partager → **Sur l'écran d'accueil**.
Une nouvelle version s'installe automatiquement au lancement suivant de l'app.

(Alternative : `netlify.toml` est prêt, `BASE_PATH` par défaut = `/`.)
