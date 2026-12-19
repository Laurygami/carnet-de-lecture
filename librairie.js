/*
  📚 Page « Ma librairie » : tous les livres du membre (lus, en cours, à lire), rangés par genre
*/

document.addEventListener("DOMContentLoaded", () => {
    const e = UI.echapper;
    const zone = document.getElementById("zone");

    const FILTRES = [["", "Tous"], ["lu", "Lus"], ["en_cours", "En cours"], ["a_lire", "À lire"], ["abandonne", "Abandonnés"]];
    const ORDRE = { en_cours: 0, a_lire: 1, lu: 2, abandonne: 3 };
    let filtre = new URLSearchParams(location.search).get("statut") || "";
    let recherche = "";
    let type = "";

    function rendu(etat) {
        const tous = etat.livres;
        const compte = s => s ? tous.filter(l => l.statut === s).length : tous.length;
        const types = [...new Set(tous.map(l => l.categorie))].sort(UI.triFr);

        zone.innerHTML = `
            <div class="barre-librairie">
                <div class="filtres-statut" role="group" aria-label="Afficher">
                    ${FILTRES.map(([v, t]) => `
                        <button type="button" class="puce-filtre" data-filtre="${v}" aria-pressed="${v === filtre}">
                            ${t} <span class="puce-nombre">${compte(v)}</span>
                        </button>`).join("")}
                </div>
                <div class="barre-librairie-droite">
                    ${types.length > 1 ? `
                        <label class="visuellement-cache" for="lib-type">Type</label>
                        <select id="lib-type" class="select-doux">
                            <option value="">Tous les types</option>
                            ${types.map(t => `<option ${t === type ? "selected" : ""}>${e(t)}</option>`).join("")}
                        </select>` : ""}
                    <label class="visuellement-cache" for="lib-recherche">Rechercher dans ma librairie</label>
                    <input type="search" id="lib-recherche" class="champ-recherche-doux" placeholder="Rechercher…" value="${e(recherche)}" autocomplete="off">
                    <button type="button" class="bouton" data-ajouter>
                        ${UI.svg('<path d="M12 5v14"/><path d="M5 12h14"/>')} Ajouter un livre
                    </button>
                </div>
            </div>
            <p class="compteur-resultats" id="lib-compteur" aria-live="polite"></p>
            <div id="lib-liste"></div>`;

        zone.querySelector("#lib-recherche").addEventListener("input", ev => { recherche = ev.target.value; afficherListe(); });
        zone.querySelector("#lib-type")?.addEventListener("change", ev => { type = ev.target.value; afficherListe(); });
        afficherListe();
    }

    function afficherListe() {
        const liste = zone.querySelector("#lib-liste");
        const q = UI.normaliser(recherche.trim());
        const resultats = Suivi.etat.livres.filter(l =>
            (!filtre || l.statut === filtre) &&
            (!type || l.categorie === type) &&
            (!q || UI.normaliser(`${l.titre} ${l.auteur} ${l.genre}`).includes(q)));

        zone.querySelector("#lib-compteur").textContent =
            `${UI.pluriel(resultats.length, "livre")}${filtre || q || type ? " trouvé" + (resultats.length > 1 ? "s" : "") : " dans ta librairie"}`;

        if (!Suivi.etat.livres.length) {
            liste.innerHTML = `
                <div class="vide-doux vide-grand">
                    <p><strong>Ta librairie est encore vide.</strong></p>
                    <p>Ajoute les livres que tu as lus, ceux que tu lis et ceux qui t'attendent. Tu peux aussi piocher dans les <a href="recommandations.html">recommandations</a>.</p>
                </div>`;
            return;
        }
        if (!resultats.length) {
            liste.innerHTML = `<div class="vide-doux"><p>Aucun livre ne correspond.</p></div>`;
            return;
        }

        const parGenre = {};
        resultats.forEach(l => (parGenre[l.genre] ??= []).push(l));
        const genres = Object.keys(parGenre).sort((a, b) => a === "Sans genre" ? 1 : b === "Sans genre" ? -1 : UI.triFr(a, b));

        liste.innerHTML = genres.map((g, i) => {
            const livresTries = parGenre[g].sort((a, b) => ORDRE[a.statut] - ORDRE[b.statut] || UI.triFr(a.titre, b.titre));
            return `
                <section class="genre-section" data-genre="${UI.slug(g)}" aria-labelledby="lg-${i}">
                    <h2 id="lg-${i}">${e(g)} <span class="compteur">${UI.pluriel(livresTries.length, "livre")}</span></h2>
                    <ul class="liste-livres">${livresTries.map(carte).join("")}</ul>
                </section>`;
        }).join("");

        if (typeof chargerCouvertures === "function") chargerCouvertures(liste);
    }

    const carte = l => `
        <li>
            <article class="livre livre-suivi" data-genre="${UI.slug(l.genre)}">
                ${UI.couverture(l)}
                <div class="livre-infos">
                    <h3><button type="button" class="lien-carte" data-modifier="${l.id}">${e(l.titre)}</button></h3>
                    <p class="livre-auteur">${e(l.auteur)}</p>
                    ${l.statut === "en_cours" ? Suivi.progression(l) : ""}
                    <div class="etiquettes">
                        ${Suivi.etiquetteStatut(l)}
                        ${l.categorie !== "Roman" ? `<span class="tag-type">${e(l.categorie)}</span>` : ""}
                        ${l.format ? `<span class="tag-type">${Suivi.FORMATS[l.format]}</span>` : ""}
                    </div>
                    ${Suivi.etoiles(l.note)}
                    ${l.statut === "lu" && l.fin ? `<p class="livre-date">Terminé le ${UI.dateCourte(l.fin)}</p>` : ""}
                </div>
            </article>
        </li>`;

    zone.addEventListener("click", ev => {
        const b = ev.target.closest("button");
        if (!b) return;
        if (b.dataset.filtre !== undefined) {
            filtre = b.dataset.filtre;
            zone.querySelectorAll("[data-filtre]").forEach(x => x.setAttribute("aria-pressed", x === b));
            const p = new URLSearchParams(location.search);
            filtre ? p.set("statut", filtre) : p.delete("statut");
            history.replaceState(null, "", p.toString() ? `?${p}` : location.pathname);
            afficherListe();
        } else if (b.dataset.ajouter !== undefined) {
            Suivi.ouvrirEditeur({ statut: filtre || "lu" });
        } else if (b.dataset.modifier) {
            Suivi.ouvrirEditeur({ livre: Suivi.etat.livres.find(l => String(l.id) === b.dataset.modifier) });
        }
    });

    Suivi.demarrer(zone, rendu);
});
