# @digital-kickoff-labs/nonono-jose-js

## 0.4.0

### Minor Changes

- 325cfc4: React Native : `overlayContainer` place le widget au-dessus des modales natives (`FullWindowOverlay` sur iOS), `captureScreen` capture la fenêtre entière sans le widget, et chaque toucher relève l'élément de l'app sous le doigt (composants, `testID`, texte) pour les annotations IA et les commentaires (`Anchor.label`, gardé par le serveur). Panneau « Fils de l'écran », ouvert depuis le compteur de l'outil commentaire pour un admin et depuis un bouton de la barre pour les autres.
- fd87209: Panneau « Fils de la page » : les fils de la page, ouverts d'abord. Un clic fait défiler jusqu'à l'épingle du fil et l'ouvre. Il s'ouvre depuis le compteur de l'outil commentaire pour un admin, et depuis un bouton de la barre pour les autres.

## 0.3.0

### Minor Changes

- 2328530: Retours après la mise en service sur LYNÉO :
  - Annotations IA (web) : un bouton de la barre envoie celles de toutes les pages en un clic, puis vide le lot.
  - Webhook condensé : `{ project, markdown, sentBy }`, avec une ligne par annotation. `notes` disparaît et `sentBy` devient `Nom <e-mail>`.
  - `AI_WEBHOOK_URL` accepte une URL par projet (`projet=url`).
  - La capture d'un message est masquée derrière « Voir la capture », qui l'ouvre en plein écran.
  - Résoudre, Rouvrir et Supprimer passent en boutons icônes (web).

## 0.2.0

### Minor Changes

- 1abe2c5: Page admin servie à la racine du serveur : les retours de tous les projets, projet par projet. `GET /threads` (admin) liste tous les fils, `Conversations` accepte de ne pas recevoir de `project` et propose la connexion quand on est déconnecté.
