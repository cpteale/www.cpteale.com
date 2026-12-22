# CPTEALE

Page d’accueil bilingue consacrée aux projets de simulation de vol de CPTEALE. Le site est statique et se consulte sans compilation. La boutique reste prévue pour une prochaine étape.

## Aperçu

Lancer `npm run dev` avec Node.js 22 ou plus récent. Le serveur de développement écoute sur [127.0.0.1:5173](http://127.0.0.1:5173) et propose le [centre d’aide](http://127.0.0.1:5173/support/). La variable d’environnement `PORT` permet de choisir un autre port. Aucune dépendance à installer.

La commande `npm run check` vérifie la syntaxe, les liens locaux, les images du catalogue et la détection des langues.

## Catalogue

1. Placer les visuels WebP dans `assets/images/`.
2. Ajouter une entrée dans `projects.js` en reprenant la structure d’une fiche existante. Choisir un identifiant unique et une catégorie parmi `app`, `scenery` et `livery`.
3. Rédiger le titre, le résumé et le descriptif en français puis en anglais. Renseigner le nom du fichier de couverture sans extension dans `cover`.
4. Dans `images`, renseigner les captures de la fiche avec leurs légendes dans les deux langues. La galerie rassemble automatiquement ces images. Reporter le titre dans la liste de secours `noscript` de `index.html`.

Les textes du carrousel se trouvent dans `app.js`. Les textes de navigation figurent dans `index.html` et `support/index.html`. Par défaut, le site sélectionne la première langue française ou anglaise indiquée par le navigateur et se replie sur l’anglais. Le menu de langue mémorise le choix manuel sur les deux pages. Le mode automatique efface cette préférence.

## Assistance

Les fiches pointent vers `/support/?product=identifiant`. Le menu de sélection reprend les entrées de `projects.js`. Le lien de contact ouvre la messagerie avec un modèle de courriel, sans collecte de données par un formulaire. Les adresses de contact sont définies dans `support.js`. Les demandes liées à une commande simMarket renvoient vers leur service client.

## Images et police

Le logo fourni est conservé dans `assets/cpteale.png`. Le serveur local et la compilation préparent un fichier SVG qui contient le PNG original, cadre le logo et masque le fond gris à l’affichage. L’en-tête, le pied de page et l’icône de l’onglet utilisent le même fichier.

Les captures et rendus proviennent des projets FSim Replay, Dakar-Plateau, GOOY, Air Sénégal Teranga Prestige, Overhead 777 et de l’aperçu de FlightDeck Bridge. La fiche FlightSim Bridge reprend ce dernier aperçu, sous son nom d’origine dans la légende.

Les quatre illustrations de couverture sont décrites dans [Visuels](VISUELS.md). La police Manrope est hébergée localement sous [licence SIL Open Font License](assets/fonts/OFL.txt).

## Fichiers du site

Exécuter `npm run build` puis publier le contenu de `dist/`. Le serveur Node sert uniquement à prévisualiser le site sur la machine de développement. Le dossier de préparation `.preview/` et les sources de documentation restent en dehors du déploiement.
