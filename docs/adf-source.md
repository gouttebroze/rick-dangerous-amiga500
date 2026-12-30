# Source ADF et périmètre

L’image jointe a été inspectée localement, sans la modifier :

- format détecté : **Amiga DOS disk, DD 880 KiB** ;
- taille : **901 120 octets** ;
- volume : `Rick Dangerous by QUARTEX` ;
- exécutable principal : `rickdangrous`, environ 163 Kio ;
- les noms `SOUTH AMERICA`, `EGYPT`, `SCHWARZENDUMPF` et `MISSILE BASE` sont présents dans les données de l’exécutable.

L’exécutable est compressé. Une reproduction strictement identique des cartes demanderait une reverse engineering supplémentaire du chargeur et des tables de niveau. Pour rester dans le même esprit que le projet Marble Madness, cette implémentation crée donc **quatre niveaux originaux inspirés** des régions et du gameplay.

L’ADF, l’exécutable extrait et les ressources propriétaire ne sont pas inclus dans le dépôt Git ni dans l’image Docker. Le rendu utilise uniquement des formes Canvas et des palettes originales.
