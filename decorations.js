/* ✍️ Citations affichées sous le titre de l'accueil (une au hasard à chaque visite) */
const citations = [
    "Lire, c’est rêver les yeux ouverts",
    "Chaque livre laisse une trace dans le cœur",
    "Les mots sont des refuges",
    "Un livre, une émotion",
    "Mon carnet, mes histoires"
];

document.addEventListener("DOMContentLoaded", () => {
    const zone = document.getElementById("citation");
    if (zone) {
        zone.textContent = citations[Math.floor(Math.random() * citations.length)];
    }
});
