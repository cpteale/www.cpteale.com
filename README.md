# CPTEALE

Site bilingue consacré aux projets de simulation de vol de CPTEALE. Les pages publiques sont statiques. Les statistiques et la connexion privée utilisent deux fonctions serveur. La boutique reste prévue pour une prochaine étape.

## Aperçu

Avec Node.js 22 ou plus récent, exécuter `npm ci` puis `npm run dev`. Le serveur de développement écoute sur [127.0.0.1:5173](http://127.0.0.1:5173) et propose le [centre d’aide](http://127.0.0.1:5173/support/). La variable d’environnement `PORT` permet de choisir un autre port. Définir `CPTEALE_TEST_ACCESS` avec un code de test éphémère pour activer localement l’administration sur une base en mémoire.

La commande `npm run check` vérifie la syntaxe, les liens locaux, les images du catalogue et la détection des langues.

## Catalogue

1. Placer les visuels WebP dans `assets/images/`.
2. Ajouter une entrée dans `projects.js` en reprenant la structure d’une fiche existante. Choisir un identifiant unique et une catégorie parmi `app`, `scenery` et `livery`.
3. Rédiger le titre, le résumé et le descriptif en français puis en anglais. Renseigner le nom du fichier de couverture sans extension dans `cover`.
4. Dans `images`, renseigner les captures de la fiche avec leurs légendes dans les deux langues. La galerie rassemble automatiquement ces images. Reporter le titre dans la liste de secours `noscript` de `index.html`.

Les textes du carrousel se trouvent dans `app.js`. Les textes de navigation figurent dans `index.html` et `support/index.html`. Par défaut, le site sélectionne la première langue française ou anglaise indiquée par le navigateur et se replie sur l’anglais. Le menu de langue mémorise le choix manuel sur les deux pages. Le mode automatique efface cette préférence.

## Assistance

Les fiches pointent vers `/support/?product=identifiant`. Le menu de sélection reprend les entrées de `projects.js`. Le lien de contact ouvre la messagerie avec un modèle de courriel, sans collecte de données par un formulaire. Les adresses de contact sont définies dans `support.js`.

## Images et police

Le logo fourni est conservé dans `assets/cpteale.png`. Le serveur local et la compilation préparent un fichier SVG qui contient le PNG original, cadre le logo et masque le fond gris à l’affichage. L’en-tête, le pied de page et l’icône de l’onglet utilisent le même fichier.

Les captures et rendus proviennent des projets FSim Replay, Dakar-Plateau, GOOY, Air Sénégal Teranga Prestige, Overhead 777 et de l’aperçu de FlightDeck Bridge. La fiche FlightSim Bridge reprend ce dernier aperçu, sous son nom d’origine dans la légende.

Les quatre illustrations de couverture sont décrites dans [Visuels](VISUELS.md). La police Manrope est hébergée localement sous [licence SIL Open Font License](assets/fonts/OFL.txt).

## Fichiers du site

Installer les dépendances avec `npm ci`. Exécuter `npm run check` puis `npm run build`. Déployer le projet Vercel à partir de la racine du dépôt, avec les fonctions de `api/` et la configuration de `vercel.json`. Une archive statique de `dist/` seule ne fournit pas les fonctions serveur.

## Administration

La page `/admin` est réservée au propriétaire. La fonction de connexion et celle de mesure utilisent une base Neon dédiée, fournie par la variable serveur `CPTEALE_DATABASE_URL` ou `DATABASE_URL`. La variable sensible `CPTEALE_SETUP_HASH` contient l’empreinte SHA-256 en hexadécimal d’un code aléatoire privé de 32 octets encodé en hexadécimal. Ne jamais publier le code ou les variables. La première activation avec ce code crée le compte unique, puis toute nouvelle activation est refusée. Une nouvelle connexion remplace la session précédente. La session expire après huit heures.

Les compteurs sont agrégés par jour UTC sur 30 jours. Un clic e-mail ne prouve pas un envoi. Les pages vues ne sont pas des visiteurs uniques. La mesure est désactivée en local et quand le navigateur indique GPC ou Do Not Track. Les tests utilisent une base PostgreSQL en mémoire indépendante.
