# Forest Run

Un jeu de course (runner) et son éditeur de niveaux, codés en HTML, CSS et JavaScript, sans framework ni étape de build.

Sautez par-dessus les champignons, baissez-vous sous les oiseaux, et allez au bout du niveau.

## Design

Le jeu est prévu pour l'ordinateur : accueil, partie en cours et éditeur de niveaux.

### Ordinateur

<p align="center">
  <img src="docs/screenshots/desktop-1.jpg" alt="Forest Run, ordinateur : Accueil" width="32%">
  <img src="docs/screenshots/desktop-2.jpg" alt="Forest Run, ordinateur : Partie en cours" width="32%">
  <img src="docs/screenshots/desktop-3.jpg" alt="Forest Run, ordinateur : Éditeur de niveaux" width="32%">
</p>

## Jouer

Les pages chargent les niveaux avec `fetch`, il faut donc un petit serveur local (ouvrir `index.html` directement depuis le disque ne marche pas) :

```bash
npm start          # http://localhost:8080
```

Le Live Server de VS Code ou `python3 -m http.server` font aussi l'affaire.

| Action | Touches |
| --- | --- |
| Sauter | Espace, ↑ ou Z |
| S'accroupir | ↓ ou S (maintenir) |
| Pause | Échap ou le bouton Pause |

## Structure

```
index.html            écran d'accueil et choix du niveau
main.html             le jeu (main.html?level=1 à 5)
editor.html           l'éditeur (editor.html?level=N pour partir d'un niveau existant)
screens/              game over, victoire, informations, paramètres
scripts/core.js       logique pure (niveaux, collisions, score, opérations de l'éditeur), testée sous Node
scripts/level.js      chargement d'un .jmpr, sol, blocks, oiseaux, sons
scripts/game.js       boucle de jeu (requestAnimationFrame), saut, accroupi, pause
scripts/editor.js     éditeur de niveaux
scripts/home.js       choix du niveau sur l'accueil
scripts/result.js     score final et Restart sur les écrans de fin
scripts/levels/*.jmpr les niveaux (JSON)
```

Un fichier `.jmpr` est du JSON : `title`, `creator`, `difficulty` (1 à 5, plus c'est haut plus ça défile vite) et `blocks`, une liste d'au plus 144 blocks de type `A` (vide), `B` (champignon) ou `C` (oiseau).

## Éditeur

Cliquez sur un block pour ouvrir le menu : ajouter un block après celui-ci, le remplacer, le supprimer, ou télécharger le niveau en `.jmpr`. Pour jouer un niveau créé, remplacez l'un des fichiers `scripts/levels/levelN.jmpr`.

## Tests

```bash
npm test                         # logique, fichiers de niveaux, liens (sans dépendance)
npm install
npx playwright install chromium
npm run test:e2e                 # parcours complets dans Chromium
```

Les tests navigateur jouent une partie avec un bot, vérifient la pause, le game over, la victoire avec le score, l'éditeur (ajout, remplacement, suppression, téléchargement) et le réglage du son.

## Modifications du 15 décembre 2026

Nettoyage, refactorisation, corrections, optimisation et tests ([PR 1](https://github.com/YohannDCz/webrunner-w3c/pull/1)).

### Nettoyage
- Suppression des 30 copies en double créées par le Finder (`* 2.js`, `* 2.css`, `* 2.png`), des `.DS_Store` et des assets inutilisés (polices locales, `étoiles/`, `pieces/`, `bird.js`, `bird5.pn.png`).
- Les 11 petits scripts globaux sont remplacés par `core.js`, `level.js`, `game.js`, `editor.js`, `home.js` et `result.js`. Le code mort (`readingJson.js`, blocs commentés) est retiré.
- Les ~300 lignes de sol répétées dans `main.html` et `editor.html` sont générées en JavaScript.
- `Editor.html` devient `editor.html` (et de même pour son script et sa feuille de style), `runner debout.png` devient `runner_debout.png`.

### Corrections
- Le lien « Editer » et les fichiers de l'éditeur donnaient une 404 sur un hébergement sensible à la casse (Vercel, GitHub Pages).
- Le bouton Play et les images d'obstacles utilisaient des chemins `../` qui cassaient hors de la racine du site.
- Le niveau choisi sur l'accueil est transmis au jeu (`main.html?level=N`) ; avant, le jeu lançait toujours le niveau 4. Restart rejoue le même niveau.
- La pause est un menu dans la page qui fige la partie, au lieu de recharger le niveau.
- La touche Échap fonctionne (`keydown` au lieu de `keypress`).
- Les écrans de fin affichent le score final.
- Éditeur : les ajouts et suppressions ne décalent plus les blocks visés, 144 blocks maximum, au moins 1 block, nom de fichier nettoyé, annulation du nom gérée, et la pause ne perd plus les modifications.
- Une difficulté inconnue ne casse plus la vitesse, se relever ne dépend plus de n'importe quelle touche, les balises audio déclarent le bon type.
- Sons de saut et d'accroupissement branchés, réglage du son fonctionnel (enregistré dans le navigateur). Les champs de touches, qui ne faisaient rien, affichent maintenant les commandes.

### Optimisation
- Une seule boucle `requestAnimationFrame` remplace plusieurs `setInterval` ; elle ne mesure que les prochains obstacles au lieu des 144 à chaque tick.
- Le décor défile avec une animation `transform` par couche au lieu de 144 animations de `left`.
- Oiseaux : une image et un minuteur partagé au lieu de 14 images et un `setInterval` chacun.
- Images converties en WebP et redimensionnées quand l'affichage le permet : assets de 13,4 Mo à 1,9 Mo.
- Requêtes Google Fonts réduites aux graisses utilisées.

### Tests
- `npm test` : 38 tests Node (logique, chaque fichier `.jmpr`, chaque lien et asset avec la casse exacte).
- `npm run test:e2e` : 7 tests Playwright dans Chromium.
- Un workflow GitHub Actions lance les deux à chaque push et pull request.

## Historique

Projet d'école réalisé en équipe dans un délai court. La version d'origine avait plusieurs manques, corrigés depuis :

- le choix du niveau sur l'accueil n'était pas transmis au jeu (il passe maintenant dans l'URL) ;
- la pause rechargeait le niveau (c'est maintenant un menu dans la page qui fige la partie) ;
- les écrans de fin n'affichaient pas le score ;
- la touche Échap ne marchait pas ;
- l'éditeur et certains liens cassaient sur un hébergement sensible à la casse ;
- les sons de saut et d'accroupissement n'étaient pas branchés, et le réglage du son ne faisait rien.

Les assets d'un niveau (`assets` dans les `.jmpr`) ne sont toujours pas lus : le jeu utilise ses propres images.
