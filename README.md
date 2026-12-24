# CPTEALE

Site bilingue consacré aux projets de simulation de vol de CPTEALE. Le catalogue, les actualités, les statistiques et les espaces privés utilisent les fonctions Vercel et PostgreSQL. Le site n’encaisse aucun paiement.

## Aperçu

Avec Node.js 22 ou plus récent, exécuter `npm ci` puis `npm run dev`. Le serveur de développement écoute sur [127.0.0.1:5173](http://127.0.0.1:5173) et propose le [centre d’aide](http://127.0.0.1:5173/support/). La variable d’environnement `PORT` permet de choisir un autre port. Définir `CPTEALE_TEST_ACCESS` avec un code de test éphémère pour activer localement l’administration sur une base en mémoire.

La commande `npm run check` compile les pages, vérifie les liens et les langues, puis teste les deux espaces privés avec des bases PostgreSQL temporaires. Elle couvre aussi les droits de téléchargement, les versions, les brouillons, les liens et adresses courtes, les codes de secours et la restauration.

## Catalogue

1. Ouvrir [l’administration](https://www.cpteale.com/admin), puis **Produits** ou **Actualités**. Choisir une fiche ou créer une publication. Les adresses courtes sont définitives. Exemple de fiche, [Dakar-Yoff](https://www.cpteale.com/products/dakar-yoff).
2. Remplir les deux langues et vérifier la couverture. Ajouter au moins une capture légendée pour chaque produit. Importer uniquement des images destinées au public. Une image importée est accessible par son lien, même en brouillon. Le serveur accepte 100 images supplémentaires, compressées par le navigateur.
3. Choisir le statut et ajouter les liens publics, un par type : site officiel, achat, téléchargement, code source, vidéo ou documentation. Le premier devient le bouton principal de la fiche. Réserver les liens privés et les licences au menu **Clients**. Un changement de version publié conserve jusqu’à 20 versions précédentes. Un article peut être relié à sa fiche.
4. **Enregistrer le brouillon** conserve la version publique. **Publier** rend les changements visibles au prochain chargement, sans redéploiement. **Dépublier** retire la fiche du catalogue et suspend son accès dans les comptes clients. Les données restent disponibles dans l’éditeur.

`projects.js` et `content.js` initialisent le catalogue d’une base neuve. Une modification de ces fichiers ne remplace pas les publications enregistrées dans Neon.

Les textes du carrousel se trouvent dans `app.js`. Les textes de navigation figurent dans `index.html` et `support/index.html`. Par défaut, le site sélectionne la première langue française ou anglaise indiquée par le navigateur et se replie sur l’anglais. Le menu de langue mémorise le choix manuel sur les deux pages. Le mode automatique efface cette préférence.

## Liens et redirections

Chaque fiche publiée possède une adresse courte, `/go/identifiant`, qui redirige vers son premier lien public. L’adresse `/go/identifiant/type` vise un lien précis, par exemple `/go/dakar-yoff/download`. Les types sont `website`, `buy`, `download`, `source`, `video` et `docs`. Les boutons des fiches passent par ces adresses. Un lien peut avoir une variante anglaise, et la redirection suit alors la langue du visiteur. Sans lien correspondant, l’adresse mène à la fiche. Modifier un lien dans l’administration change la destination sans toucher aux adresses déjà partagées.

L’onglet **Liens** liste ces adresses et gère les adresses personnalisées à la racine du site, comme `/replay`. Une adresse personnalisée suit le premier lien d’une fiche, ouvre une fiche ou mène à un autre site en HTTPS. Elle ne peut pas porter le nom d’une page existante. Les fichiers du site passent toujours avant elle, et `lib/redirect.mjs` contient la liste des noms réservés. Toute autre adresse inconnue d’un seul segment interroge la base avant de répondre 404.

Les redirections sont comptées par fiche et par type de lien, puis par adresse personnalisée. Les aperçus de lien, les robots, les préchargements et les navigateurs qui indiquent GPC ou Do Not Track sont redirigés sans être comptés. Sur Vercel, les réécritures de `vercel.json` confient ces chemins à `api/go.mjs`. Sans l’API locale, le serveur de développement suit les liens du catalogue initial.

## Assistance

Les fiches pointent vers `/support/?product=identifiant`. La page publique propose un courriel prérempli. Le client peut aussi se connecter à [son espace](https://www.cpteale.com/account) et suivre une demande dans le site. Répondre depuis **Support** dans l’administration. Les réponses sont consultables dans le compte, sans envoi de courriel.

L’inscription est ouverte à tous avec un pseudonyme et un mot de passe de 15 caractères minimum. Le code de récupération personnel apparaît une seule fois. Préserver le code et l’identifiant. Un nouveau compte ne donne accès à aucun produit privé.

Dans **Clients**, vérifier l’identité de l’acheteur et le pseudonyme via un canal de confiance avant d’attribuer un produit, une licence ou un lien HTTPS de distribution. L’identifiant seul ne prouve aucun achat. Choisir de préférence un lien temporaire ou protégé par le distributeur. La révocation coupe les nouveaux accès sur CPTEALE. Elle ne révoque pas une URL externe déjà obtenue. Les montants facultatifs résument les accès actuels, sans connexion à une place de marché. Le bouton **Réinviter** réinitialise l’accès et invalide la session et le code de secours de ce compte.

## Images et police

Le logo fourni est conservé dans `assets/cpteale.png`. Le serveur local et la compilation préparent un fichier SVG qui contient le PNG original, cadre le logo et masque le fond gris à l’affichage. L’en-tête, le pied de page et l’icône de l’onglet utilisent le même fichier.

Les captures et rendus proviennent des projets FSim Replay, Dakar-Plateau, GOOY, Air Sénégal Teranga Prestige, Overhead 777 et de l’aperçu de FlightDeck Bridge. La fiche FlightSim Bridge reprend ce dernier aperçu, sous son nom d’origine dans la légende.

Les quatre illustrations de couverture sont décrites dans [Visuels](VISUELS.md). La police Manrope est hébergée localement sous [licence SIL Open Font License](assets/fonts/OFL.txt).

## Fichiers du site

Installer les dépendances avec `npm ci`. Exécuter `npm run check` puis `npm run build`. Déployer le projet Vercel à partir de la racine du dépôt, avec les fonctions de `api/` et la configuration de `vercel.json`. Une archive statique de `dist/` seule ne fournit pas les fonctions serveur.

## Administration

La page `/admin` est réservée au propriétaire. La fonction de connexion et celle de mesure utilisent une base Neon dédiée, fournie par la variable serveur `CPTEALE_DATABASE_URL` ou `DATABASE_URL`. La variable sensible `CPTEALE_SETUP_HASH` contient l’empreinte SHA-256 en hexadécimal d’un code aléatoire privé de 32 octets encodé en hexadécimal. Ne jamais publier le code ou les variables. La première activation avec ce code crée le compte unique, puis toute nouvelle activation est refusée. Une nouvelle connexion remplace la session précédente. La session expire après huit heures.

Les compteurs sont agrégés par jour UTC sur 30 jours. Un clic e-mail ne prouve pas un envoi. Les pages vues ne sont pas des visiteurs uniques. La mesure est désactivée en local et quand le navigateur indique GPC ou Do Not Track. Les tests utilisent une base PostgreSQL en mémoire indépendante.

Pour une base neuve, le formulaire initial est disponible sous `/admin?setup`. Sur le site existant, utiliser **Connexion**. Dans **Sécurité**, confirmer le mot de passe, associer l’application d’authentification puis saisir ses six chiffres. Conserver les codes de secours hors ligne. Une récupération invalide le jeu complet et nécessite de réassocier le second facteur.

## Sauvegardes et reprise

La production utilise `CPTEALE_VAULT` pour les licences, les liens et le second facteur, `CPTEALE_ARCHIVE_KEY` pour les archives et `CRON_SECRET` pour la tâche Vercel. Les trois secrets sont indépendants et générés à partir de 32 octets aléatoires encodés en hexadécimal. Préserver les clés de reprise hors du dépôt. Un changement de clé sans migration rendrait les anciennes données illisibles.

La tâche quotidienne `/api/backup` écrit une archive chiffrée dans un stockage Vercel Blob privé. Chaque jour de la semaine dispose de son emplacement. Le tableau **Sécurité** affiche la dernière réussite. L’archive contient les comptes, publications, images importées, adresses personnalisées, droits, tickets et compteurs agrégés. Elle exclut les sessions, invitations en attente et identifiants temporaires de visite. Le code et les médias initiaux sont dans Git.

Pour une reprise, récupérer le fichier privé `cpteale/day-N.bin` avec une session autorisée. Fournir `CPTEALE_ARCHIVE_KEY` en environnement à `node tools/restore.mjs chemin-du-fichier` pour contrôler l’archive. Pour restaurer, définir aussi `CPTEALE_NEW_DATABASE_URL` vers une base **vide** et ajouter `--restore-to-empty` à la commande. Tester la copie avec la clé `CPTEALE_VAULT` d’origine avant de basculer le site. Réémettre les invitations en attente.

## Signature Windows

Le script `tools/Sign-Release.ps1` attend un fichier de version non signé, l’empreinte d’un certificat de signature de code valide dans le magasin personnel Windows et une URL HTTPS d’horodatage. Il appelle SignTool du SDK Windows, vérifie la signature et affiche le SHA-256. Ne publier que les versions vérifiées. Le script ne téléverse aucun fichier.
