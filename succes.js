/*
  🏅 Page « Mes succès » : badges débloqués au fil des lectures
*/

document.addEventListener("DOMContentLoaded", () => {
    const e = UI.echapper;
    const zone = document.getElementById("zone");

    function rendu() {
        const liste = Suivi.succes();
        const obtenus = liste.filter(s => s.obtenu);
        const s = Suivi.stats();
        const format = n => n.toLocaleString("fr-FR");

        zone.innerHTML = `
            <ul class="stats-mois" aria-label="Mes chiffres">
                <li><strong>${obtenus.length}<small> / ${liste.length}</small></strong><span>succès obtenus</span></li>
                <li><strong>${format(s.lus)}</strong><span>${s.lus > 1 ? "livres lus" : "livre lu"}</span></li>
                <li><strong>${format(s.pages)}</strong><span>pages lues</span></li>
                <li><strong>${s.serieMax}</strong><span>jours d'affilée (record)</span></li>
            </ul>

            <ul class="grille-succes">
                ${[...obtenus, ...liste.filter(x => !x.obtenu)].map(badge).join("")}
            </ul>`;
    }

    const badge = def => {
        const pct = Math.round(def.max ? def.valeur / def.max * 100 : 0);
        return `
            <li class="badge ${def.obtenu ? "obtenu" : "verrouille"}" data-couleur="${def.couleur}">
                <div class="badge-medaille" aria-hidden="true">${Suivi.iconeSucces(def, 34)}</div>
                <h2>${e(def.titre)}</h2>
                <p>${e(def.texte)}</p>
                ${def.obtenu
                    ? `<p class="badge-etat">${UI.svg('<path d="M5 12l4 4 10-10"/>')} Obtenu</p>`
                    : def.max
                        ? `<div class="progression" role="progressbar" aria-valuemin="0" aria-valuemax="${def.max}" aria-valuenow="${def.valeur}" aria-label="Progression : ${def.valeur} sur ${def.max}">
                               <span style="width:${pct}%"></span>
                           </div>
                           <p class="badge-etat">${def.valeur.toLocaleString("fr-FR")} / ${def.max.toLocaleString("fr-FR")}</p>`
                        : `<p class="badge-etat">Fixe d'abord un objectif dans « Ma pile »</p>`}
            </li>`;
    };

    Suivi.demarrer(zone, rendu, {
        titre: "Tes succès t'attendent",
        texte: "Connecte-toi pour débloquer des badges au fil de tes lectures : premiers livres, séries de jours, mille pages…"
    });
});
