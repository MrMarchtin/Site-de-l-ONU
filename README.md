# Site de l'ONU pour serveur Minecraft RP

Site statique (HTML/CSS/JS) + Firebase (Authentication, Firestore, Hosting). Fonctionne sur le plan gratuit Spark, sans carte bancaire : aucun fichier n'est envoyé, les lois sont saisies sous forme de texte.

## Pages
- `index.html` : accueil, livres des lois, dernières lois et communiqués
- `livre.html?id=…` : lois d'un livre, texte complet affiché
- `factions.html` / `faction.html?id=…` : factions, communiqués, bouton « Soutenir »
- `connexion.html` : connexion et inscription (avec demande de faction + justificatif)
- `compte.html` : profil, soutiens, suivi des demandes de faction
- `chef.html` : le chef publie sur sa faction
- `juge.html` : juges/magistrats créent les livres et saisissent le texte des lois
- `admin.html` : demandes de faction, factions, fonctions des utilisateurs, modération

## Mise en route
1. Console Firebase (https://console.firebase.google.com) : créer un projet.
2. **Authentication** : activer la méthode « E-mail / mot de passe ».
3. **Firestore Database** : créer la base (mode production, région Europe).
4. **Paramètres du projet > Vos applications** : ajouter une application Web et copier la configuration dans `public/js/firebase-config.js`.
5. Installer les outils : `npm install -g firebase-tools`, puis `firebase login`.
6. Dans ce dossier : `firebase use --add` (choisir votre projet), puis `firebase deploy`.
   Cela publie le site **et** les règles de sécurité (`firestore.rules`). Ne passez pas au plan Blaze : le plan Spark gratuit suffit.

Test en local avant publication : `npx serve public` (les modules JS exigent un serveur, pas un double-clic sur le fichier).

## Créer le premier compte administrateur
1. Créez un compte normalement depuis `connexion.html`.
2. Console Firebase > Firestore > collection `users` > votre document : changez le champ `role` en `admin`.
3. Reconnectez-vous : le menu « Administration » apparaît. Les autres rôles se donnent ensuite depuis cette page.

## Modèle de données
- `users/{uid}` : pseudo, email, role (`joueur`, `chef`, `juge`, `admin`), factionId
- `books/{id}` : title, order, description
- `laws/{id}` : bookId, bookTitle, number, title, summary, content (texte de la loi)
- `factions/{id}` : name, description, leaderUid, leaderPseudo
- `posts/{id}` : factionId, factionName, title, content, authorUid, authorPseudo
- `supporters/{uid_factionId}` : uid, factionId, factionName
- `factionRequests/{id}` : uid, pseudo, factionName, description, proof (lien ou texte), status

## Sécurité
Les droits sont appliqués par les règles Firestore, pas seulement par l'interface : un joueur ne peut ni se donner un rôle, ni publier une loi, ni lire le justificatif d'un autre.

## Limites de cette première version
- Pas de suppression de comptes (Firebase Auth l'exige côté serveur) ni de bannissement.
- Un chef par faction, une faction par chef.
- Les justificatifs sont des liens ou du texte (pas de téléversement de fichier).
- Le texte d'une loi est limité à 100 000 caractères.
- La liste des soutiens affiche uniquement leur nombre.
