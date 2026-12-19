/*
  📕 Vraies couvertures des livres

  Pour chaque livre, le site essaie dans l'ordre :
    1. le champ "couverture" du livre dans livres.js (une adresse web ou un chemin d'image)
    2. une image déposée dans le dossier  couvertures/  et nommée comme l'id du livre,
       par exemple  couvertures/1984.jpg  ou  couvertures/strange_houses.jpg
    3. la couverture trouvée sur Open Library grâce au champ "isbn"
  Si rien ne marche, la couverture générée (couleur du genre) reste affichée.
*/

function sourcesCouverture(livre, grande) {
    const sources = [];
    if (livre.couverture) sources.push(livre.couverture);
    sources.push(`couvertures/${livre.id}.jpg`);
    if (livre.isbn) {
        const isbn = String(livre.isbn).replace(/[^0-9Xx]/g, "");
        // "default=false" : Open Library renvoie une erreur au lieu d'une image vide s'il n'a pas la couverture
        sources.push(`https://covers.openlibrary.org/b/isbn/${isbn}-${grande ? "L" : "M"}.jpg?default=false`);
    }
    return sources;
}

/* Balise <img> à placer dans une couverture générée (elle s'affiche par-dessus une fois chargée) */
function imageCouverture(livre, grande = false) {
    const sources = sourcesCouverture(livre, grande).map(encodeURI).join("|");
    // alt vide : le titre du livre est déjà écrit juste à côté, l'image est décorative
    return `<img class="couv-image" alt="" ${grande ? "" : 'loading="lazy"'} data-sources="${sources}">`;
}

/* Charge les images : si une source échoue, on passe à la suivante */
function chargerCouvertures(racine = document) {
    racine.querySelectorAll("img.couv-image[data-sources]").forEach(img => {
        const sources = img.dataset.sources.split("|");
        img.removeAttribute("data-sources");
        let i = 0;

        const essayerSuivante = () => {
            if (i >= sources.length) {
                img.remove();               // aucune image trouvée : on garde la couverture générée
                return;
            }
            img.src = sources[i++];
        };

        img.addEventListener("error", essayerSuivante);
        img.addEventListener("load", () => {
            if (img.naturalWidth < 20) {    // image vide ou minuscule : on l'ignore
                essayerSuivante();
                return;
            }
            img.parentElement.classList.add("a-image");
        });

        essayerSuivante();
    });
}
