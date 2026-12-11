# @digital-kickoff-labs/nonono-jose-react-native

## 0.2.5

### Patch Changes

- Updated dependencies
  - @digital-kickoff-labs/nonono-jose-client@0.6.1

## 0.2.4

### Patch Changes

- Après la fermeture d'un brouillon de commentaire, un appui sur le dock (dont la croix pour fermer nonono-jose) n'ouvre plus un nouveau commentaire.

## 0.2.3

### Patch Changes

- 4c2e3aa: `useOverlay` prend désormais un objet d'options : `useOverlay({ signedIn, storage, isAdmin })`. Sur mobile, un outil choisi avant la fin de la lecture du stockage n'est plus écrasé par l'ancienne valeur.
- fc74e2f: iOS et Android : un toucher sur un bouton du panneau des annotations IA (Copier, Envoyer, Vider, Fermer) n'ouvre plus de brouillon de commentaire. La zone de placement n'est plus montée sous un panneau ouvert.
- Updated dependencies [4c2e3aa]
  - @digital-kickoff-labs/nonono-jose-client@0.6.0

## 0.2.2

### Patch Changes

- 49c5796: L'outil choisi (commentaire ou IA) persiste : il est gardé dans le stockage du widget et n'est plus remis sur « Commenter » à la fermeture. Seuls les admins ont l'outil IA.
- Updated dependencies [49c5796]
  - @digital-kickoff-labs/nonono-jose-client@0.5.0

## 0.2.1

### Patch Changes

- d6017b8: React Native : sur iOS et Android, un fil s'ouvre dans un écran de conversation dédié et lisible (en-tête fixe avec statut, Résoudre/Rouvrir et Supprimer en icônes, messages en 16 px, premier commentaire mis en avant, défilement en bas). La capture se replie derrière « Voir la capture » et s'ouvre en plein écran ; la réponse reste fixée en bas, au-dessus du clavier. react-native-web garde la carte.

## 0.2.0

### Minor Changes

- 325cfc4: React Native : `overlayContainer` place le widget au-dessus des modales natives (`FullWindowOverlay` sur iOS), `captureScreen` capture la fenêtre entière sans le widget, et chaque toucher relève l'élément de l'app sous le doigt (composants, `testID`, texte) pour les annotations IA et les commentaires (`Anchor.label`, gardé par le serveur). Panneau « Fils de l'écran », ouvert depuis le compteur de l'outil commentaire pour un admin et depuis un bouton de la barre pour les autres.

### Patch Changes

- Updated dependencies [325cfc4]
- Updated dependencies [fd87209]
  - @digital-kickoff-labs/nonono-jose-js@0.4.0
  - @digital-kickoff-labs/nonono-jose-client@0.4.0

## 0.1.2

### Patch Changes

- Updated dependencies [2328530]
  - @digital-kickoff-labs/nonono-jose-client@0.3.0
  - @digital-kickoff-labs/nonono-jose-js@0.3.0

## 0.1.1

### Patch Changes

- Updated dependencies [1abe2c5]
  - @digital-kickoff-labs/nonono-jose-client@0.2.0
  - @digital-kickoff-labs/nonono-jose-js@0.2.0
