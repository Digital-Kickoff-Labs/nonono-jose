# @digital-kickoff-labs/nonono-jose-react

## 0.5.0

### Minor Changes

- Web : les bulles ne s'ancrent plus sur les ids générés (Headless UI, Radix…) et les fils déjà posés dessus sont retrouvés ; un fil dont l'élément est absent s'ouvre depuis le panneau. « Tous les fils » mène au fil sur sa page (« Voir sur la page ») et permet d'y répondre ; une réponse s'affiche sans attendre le temps réel.

### Patch Changes

- Updated dependencies
  - @digital-kickoff-labs/nonono-jose-client@0.6.1

## 0.4.2

### Patch Changes

- 4c2e3aa: `useOverlay` prend désormais un objet d'options : `useOverlay({ signedIn, storage, isAdmin })`. Sur mobile, un outil choisi avant la fin de la lecture du stockage n'est plus écrasé par l'ancienne valeur.
- Updated dependencies [4c2e3aa]
  - @digital-kickoff-labs/nonono-jose-client@0.6.0

## 0.4.1

### Patch Changes

- 49c5796: L'outil choisi (commentaire ou IA) persiste : il est gardé dans le stockage du widget et n'est plus remis sur « Commenter » à la fermeture. Seuls les admins ont l'outil IA.
- Updated dependencies [49c5796]
  - @digital-kickoff-labs/nonono-jose-client@0.5.0

## 0.4.0

### Minor Changes

- fd87209: Panneau « Fils de la page » : les fils de la page, ouverts d'abord. Un clic fait défiler jusqu'à l'épingle du fil et l'ouvre. Il s'ouvre depuis le compteur de l'outil commentaire pour un admin, et depuis un bouton de la barre pour les autres.

### Patch Changes

- Updated dependencies [325cfc4]
- Updated dependencies [fd87209]
  - @digital-kickoff-labs/nonono-jose-js@0.4.0
  - @digital-kickoff-labs/nonono-jose-client@0.4.0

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
  - @digital-kickoff-labs/nonono-jose-client@0.3.0
  - @digital-kickoff-labs/nonono-jose-js@0.3.0

## 0.2.0

### Minor Changes

- 1abe2c5: Page admin servie à la racine du serveur : les retours de tous les projets, projet par projet. `GET /threads` (admin) liste tous les fils, `Conversations` accepte de ne pas recevoir de `project` et propose la connexion quand on est déconnecté.

### Patch Changes

- Updated dependencies [1abe2c5]
  - @digital-kickoff-labs/nonono-jose-client@0.2.0
  - @digital-kickoff-labs/nonono-jose-js@0.2.0
