/*
  📅 Page « Calendrier » : pages lues jour par jour, livres terminés, séries
*/

document.addEventListener("DOMContentLoaded", () => {
    const C = Communaute;
    const e = UI.echapper;
    const zone = document.getElementById("zone");

    const auj = new Date();
    let mois = new Date(auj.getFullYear(), auj.getMonth(), 1);   // mois affiché
    let jourChoisi = UI.aujourdhui();

    const niveau = pages => !pages ? 0 : pages < 20 ? 1 : pages < 50 ? 2 : pages < 100 ? 3 : 4;
    const nomMois = d => d.toLocaleDateString("fr-FR", { month: "long", year: "numeric" }).replace(/^./, c => c.toUpperCase());

    function rendu(etat) {
        const parJour = Suivi.pagesParJour();
        const finis = {};
        etat.livres.filter(l => l.statut === "lu" && l.fin).forEach(l => (finis[l.fin] ??= []).push(l));

        const a = mois.getFullYear(), m = mois.getMonth();
        const debut = UI.dateISO(new Date(a, m, 1)), fin = UI.dateISO(new Date(a, m + 1, 0));
        const joursDuMois = Object.keys(parJour).filter(j => j >= debut && j <= fin);
        const pagesMois = joursDuMois.reduce((t, j) => t + parJour[j], 0);
        const joursLecture = [...Suivi.joursDeLecture()].filter(j => j >= debut && j <= fin).length;
        const finisMois = Suivi.lusEntre(debut, fin).length;
        const series = Suivi.series();

        // Cases du calendrier (la semaine commence le lundi)
        const decalage = (new Date(a, m, 1).getDay() + 6) % 7;
        const nbJours = new Date(a, m + 1, 0).getDate();
        const cases = [];
        for (let i = 0; i < decalage; i++) cases.push('<li class="cal-vide" aria-hidden="true"></li>');
        for (let j = 1; j <= nbJours; j++) {
            const iso = UI.dateISO(new Date(a, m, j));
            const pages = parJour[iso] || 0;
            const termines = finis[iso] || [];
            const futur = iso > UI.aujourdhui();
            const etiquette = [UI.jourLisible(iso),
                pages ? UI.pluriel(pages, "page lue", "pages lues") : (futur ? "" : "pas de lecture notée"),
                termines.length ? UI.pluriel(termines.length, "livre terminé", "livres terminés") : ""].filter(Boolean).join(", ");
            cases.push(`
                <li>
                    <button type="button" class="cal-jour niveau-${niveau(pages)} ${iso === UI.aujourdhui() ? "aujourdhui" : ""} ${futur ? "futur" : ""}"
                            data-jour="${iso}" aria-pressed="${iso === jourChoisi}" aria-label="${e(etiquette)}">
                        <span class="cal-num">${j}</span>
                        ${pages ? `<span class="cal-pages">${pages} p.</span>` : ""}
                        ${termines.length ? `<span class="cal-fini" aria-hidden="true">${UI.svg('<path d="M4 19.5V5a2 2 0 0 1 2-2h13v16H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M9 9l2 2 4-4"/>')}</span>` : ""}
                    </button>
                </li>`);
        }

        zone.innerHTML = `
            <ul class="stats-mois" aria-label="Statistiques de ${e(nomMois(mois))}">
                <li><strong>${pagesMois}</strong><span>pages lues</span></li>
                <li><strong>${joursLecture}</strong><span>${joursLecture > 1 ? "jours de lecture" : "jour de lecture"}</span></li>
                <li><strong>${finisMois}</strong><span>${finisMois > 1 ? "livres terminés" : "livre terminé"}</span></li>
                <li><strong>${series.actuelle}</strong><span>jours d'affilée <small>(record : ${series.max})</small></span></li>
            </ul>

            <div class="colonnes-calendrier">
                <section class="carte-calendrier" aria-labelledby="cal-titre">
                    <div class="cal-entete">
                        <button type="button" class="bouton-icone" data-mois="-1" aria-label="Mois précédent">
                            ${UI.svg('<path d="M15 5l-7 7 7 7"/>')}
                        </button>
                        <h2 id="cal-titre" aria-live="polite">${e(nomMois(mois))}</h2>
                        <button type="button" class="bouton-icone" data-mois="1" aria-label="Mois suivant">
                            ${UI.svg('<path d="M9 5l7 7-7 7"/>')}
                        </button>
                    </div>
                    <ol class="cal-semaine" aria-hidden="true">
                        ${["lun", "mar", "mer", "jeu", "ven", "sam", "dim"].map(j => `<li>${j}</li>`).join("")}
                    </ol>
                    <ol class="cal-grille">${cases.join("")}</ol>
                    <div class="cal-legende" aria-hidden="true">
                        <span>Moins</span>
                        ${[0, 1, 2, 3, 4].map(n => `<span class="cal-pastille niveau-${n}"></span>`).join("")}
                        <span>Plus</span>
                        <span class="cal-legende-fini">${UI.svg('<path d="M4 19.5V5a2 2 0 0 1 2-2h13v16H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M9 9l2 2 4-4"/>')} livre terminé</span>
                    </div>
                    <button type="button" class="bouton-discret bouton-petit cal-aujourdhui" data-aujourdhui>Revenir à aujourd'hui</button>
                </section>

                <section class="carte-jour" id="panneau-jour" aria-live="polite"></section>
            </div>`;

        afficherJour(etat, finis);
    }

    function afficherJour(etat, finis) {
        const panneau = zone.querySelector("#panneau-jour");
        const sessions = etat.sessions.filter(s => s.jour === jourChoisi);
        const termines = finis[jourChoisi] || [];
        const livreDe = id => etat.livres.find(l => l.id === id);
        const futur = jourChoisi > UI.aujourdhui();

        panneau.innerHTML = `
            <h2>${e(UI.jourLisible(jourChoisi).replace(/^./, c => c.toUpperCase()))}</h2>
            ${termines.length ? `
                <ul class="jour-termines">
                    ${termines.map(l => `<li>${UI.svg('<path d="M5 12l4 4 10-10"/>')} Terminé : <strong>${e(l.titre)}</strong></li>`).join("")}
                </ul>` : ""}
            ${sessions.length ? `
                <ul class="jour-sessions">
                    ${sessions.map(s => {
                        const l = livreDe(s.suivi_id);
                        return `<li>
                            <span><strong>${e(l?.titre || "Livre retiré")}</strong><br><span class="aide">${UI.pluriel(s.pages, "page")}</span></span>
                            <button type="button" class="bouton-icone" data-effacer="${s.id}" aria-label="Effacer cette lecture">
                                ${UI.svg('<path d="M5 7h14"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M6 7l1 13h10l1-13"/><path d="M9 7V4h6v3"/>')}
                            </button>
                        </li>`;
                    }).join("")}
                </ul>` : `<p class="aide">${futur ? "Ce jour n'est pas encore arrivé." : termines.length ? "" : "Aucune lecture notée ce jour-là."}</p>`}
            ${futur ? "" : `<button type="button" class="bouton bouton-large" data-noter>
                ${UI.svg('<path d="M12 5v14"/><path d="M5 12h14"/>')} Noter une lecture ce jour-là</button>`}`;
    }

    zone.addEventListener("click", async ev => {
        const b = ev.target.closest("button");
        if (!b) return;
        if (b.dataset.mois) {
            mois = new Date(mois.getFullYear(), mois.getMonth() + Number(b.dataset.mois), 1);
            rendu(Suivi.etat);
            zone.querySelector(`[data-mois="${b.dataset.mois}"]`).focus();
        } else if (b.dataset.aujourdhui !== undefined) {
            mois = new Date(auj.getFullYear(), auj.getMonth(), 1);
            jourChoisi = UI.aujourdhui();
            rendu(Suivi.etat);
        } else if (b.dataset.jour) {
            jourChoisi = b.dataset.jour;
            zone.querySelectorAll("[data-jour]").forEach(x => x.setAttribute("aria-pressed", x === b));
            const finis = {};
            Suivi.etat.livres.filter(l => l.statut === "lu" && l.fin).forEach(l => (finis[l.fin] ??= []).push(l));
            afficherJour(Suivi.etat, finis);
        } else if (b.dataset.noter !== undefined) {
            if (!Suivi.etat.livres.some(l => l.statut === "en_cours" || l.statut === "a_lire")) {
                alert("Ajoute d'abord un livre à ta pile (onglet « Ma pile »).");
                return;
            }
            Suivi.ouvrirLecture(null, jourChoisi);
        } else if (b.dataset.effacer) {
            if (!confirm("Effacer cette lecture du calendrier ?")) return;
            try { await Suivi.supprimerSession(b.dataset.effacer); }
            catch (erreur) { alert(C.traduireErreur(erreur)); }
        }
    });

    Suivi.demarrer(zone, rendu);
});
