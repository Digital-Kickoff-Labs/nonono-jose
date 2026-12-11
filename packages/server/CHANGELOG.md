# @digital-kickoff-labs/nonono-jose-server

## 0.4.3

### Patch Changes

- Updated dependencies
  - @digital-kickoff-labs/nonono-jose-react@0.5.0

## 0.4.2

### Patch Changes

- Updated dependencies [4c2e3aa]
  - @digital-kickoff-labs/nonono-jose-react@0.4.2

## 0.4.1

### Patch Changes

- Updated dependencies [49c5796]
  - @digital-kickoff-labs/nonono-jose-react@0.4.1

## 0.4.0

### Minor Changes

- 325cfc4: React Native : `overlayContainer` place le widget au-dessus des modales natives (`FullWindowOverlay` sur iOS), `captureScreen` capture la fenêtre entière sans le widget, et chaque toucher relève l'élément de l'app sous le doigt (composants, `testID`, texte) pour les annotations IA et les commentaires (`Anchor.label`, gardé par le serveur). Panneau « Fils de l'écran », ouvert depuis le compteur de l'outil commentaire pour un admin et depuis un bouton de la barre pour les autres.

### Patch Changes

- Updated dependencies [325cfc4]
- Updated dependencies [fd87209]
  - @digital-kickoff-labs/nonono-jose-js@0.4.0
  - @digital-kickoff-labs/nonono-jose-react@0.4.0

## 0.3.0

### Minor Changes

- 2328530: Retours après la mise en service sur LYNÉO :
  - Annotations IA (web) : un bouton de la barre envoie celles de toutes les pages en un clic, puis vide le lot.
  - Webhook condensé : `{ project, markdown, sentBy }`, avec une ligne par annotation. `notes` disparaît et `sentBy` devient `Nom <e-mail>`.
  - `AI_WEBHOOK_URL` accepte une URL par projet (`projet=url`).
  - La capture d'un message est masquée derrière « Voir la capture », qui l'ouvre en plein écran.
  - Résoudre, Rouvrir et Supprimer passent en boutons icônes (web).

### Patch Changes

- Updated dependencies [2328530]
  - @digital-kickoff-labs/nonono-jose-react@0.3.0
  - @digital-kickoff-labs/nonono-jose-js@0.3.0

## 0.2.0

### Minor Changes

- 1abe2c5: Page admin servie à la racine du serveur : les retours de tous les projets, projet par projet. `GET /threads` (admin) liste tous les fils, `Conversations` accepte de ne pas recevoir de `project` et propose la connexion quand on est déconnecté.

### Patch Changes

- Updated dependencies [1abe2c5]
  - @digital-kickoff-labs/nonono-jose-react@0.2.0
  - @digital-kickoff-labs/nonono-jose-js@0.2.0
