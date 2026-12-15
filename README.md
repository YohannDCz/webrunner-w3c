# Forest Run

Un jeu de course (runner) et son éditeur de niveaux, codés en HTML, CSS et JavaScript, sans framework ni étape de build.

Sautez par-dessus les champignons, baissez-vous sous les oiseaux, et allez au bout du niveau.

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

## Historique

Projet d'école réalisé en équipe dans un délai court. La version d'origine avait plusieurs manques, corrigés depuis :

- le choix du niveau sur l'accueil n'était pas transmis au jeu (il passe maintenant dans l'URL) ;
- la pause rechargeait le niveau (c'est maintenant un menu dans la page qui fige la partie) ;
- les écrans de fin n'affichaient pas le score ;
- la touche Échap ne marchait pas ;
- l'éditeur et certains liens cassaient sur un hébergement sensible à la casse ;
- les sons de saut et d'accroupissement n'étaient pas branchés, et le réglage du son ne faisait rien.

Les assets d'un niveau (`assets` dans les `.jmpr`) ne sont toujours pas lus : le jeu utilise ses propres images.
