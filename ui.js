/*
  🧭 Éléments communs à toutes les pages
    - la barre de titre et les 5 onglets (écrits une seule fois ici)
    - de petits outils : échapper le texte, dates, couvertures…

  Chaque page contient simplement :  <header class="barre-titre" data-page="pile"></header>
*/

const UI = (() => {
    const svg = chemin => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${chemin}</svg>`;

    const ICONES = {
        pile: '<path d="M4 7h16"/><path d="M5 12h14"/><path d="M3 17h18"/><path d="M6 7V4.5h12V7"/><path d="M4 17v2.5h16V17"/>',
        librairie: '<path d="M4 4v16"/><path d="M8 4v16"/><path d="M12 6l4 14"/><path d="M16 4l4 15"/><path d="M3 20h18"/>',
        recos: '<path d="M12 3l2.6 5.6 6 .7-4.4 4.1 1.2 6-5.4-3-5.4 3 1.2-6L3.4 9.3l6-.7z"/>',
        calendrier: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17"/><path d="M8 3v4"/><path d="M16 3v4"/><path d="M8 14h2"/><path d="M14 14h2"/><path d="M8 17h2"/>',
        succes: '<circle cx="12" cy="9" r="5.5"/><path d="M8.5 13.5L7 21l5-2.5 5 2.5-1.5-7.5"/>',
        compte: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/>',
        installer: '<path d="M12 3v12"/><path d="M7 10l5 5 5-5"/><path d="M5 21h14"/>'
    };

    const PAGES = [
        { id: "pile",       href: "index.html",           long: "Ma pile",         court: "Ma pile" },
        { id: "librairie",  href: "librairie.html",       long: "Ma librairie",    court: "Librairie" },
        { id: "recos",      href: "recommandations.html", long: "Recommandations", court: "Recos" },
        { id: "calendrier", href: "calendrier.html",      long: "Calendrier",      court: "Calendrier" },
        { id: "succes",     href: "succes.html",          long: "Mes succès",      court: "Succès" }
    ];

    // ---------------- Barre de titre ----------------
    const entete = document.querySelector("header.barre-titre[data-page]");
    if (entete) {
        const pageActive = entete.dataset.page;
        entete.innerHTML = `
            <div class="barre-titre-contenu">
                <a href="index.html" class="marque" aria-label="Carnet de lecture, accueil">
                    <span class="marque-logo" aria-hidden="true">
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 5.5C4.5 4 7.5 4 12 6c4.5-2 7.5-2 10-.5V19c-2.5-1.5-5.5-1.5-10 .5-4.5-2-7.5-2-10-.5z"/><path d="M12 6v13.5"/></svg>
                    </span>
                    <span class="marque-texte">
                        <span class="marque-titre">Carnet de lecture</span>
                        <span class="marque-sous-titre">le coin lecture de Laury</span>
                    </span>
                </a>
                <nav class="onglets" aria-label="Navigation principale">
                    ${PAGES.map(p => `
                        <a href="${p.href}" class="onglet" ${p.id === pageActive ? 'aria-current="page"' : ""}>
                            ${svg(ICONES[p.id])}
                            <span class="libelle-long">${p.long}</span>
                            <span class="libelle-court" aria-hidden="true">${p.court}</span>
                        </a>`).join("")}
                </nav>
                <div class="barre-actions">
                    <button type="button" id="bouton-installer" class="bouton bouton-petit" hidden>
                        ${svg(ICONES.installer)}<span class="texte-long">Installer l'app</span>
                    </button>
                    <button type="button" class="bouton-compte" id="bouton-compte" hidden>
                        ${svg(ICONES.compte)}<span data-libelle>Connexion</span>
                    </button>
                </div>
            </div>`;
    }

    // ---------------- Outils ----------------
    const echapper = t => String(t ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    const normaliser = t => (t || "").toString().normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    // "Polar & thriller" → "polar-thriller" (sert à choisir la couleur du genre)
    const slug = t => normaliser(t).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const enListe = v => Array.isArray(v) ? v : (v ? [v] : []);
    const triFr = (a, b) => a.localeCompare(b, "fr");
    // Initiale pour la couverture, en sautant les articles ("Le", "La", "L'"…)
    const initiale = titre => ((titre || "?").replace(/^(les\s|le\s|la\s|l['’]|une\s|un\s)/i, "").trim()[0] || "?").toUpperCase();

    // Dates au format "AAAA-MM-JJ" en heure locale (pas en UTC, sinon décalage d'un jour le soir)
    const dateISO = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const aujourdhui = () => dateISO(new Date());
    const versDate = iso => { const [a, m, j] = iso.split("-").map(Number); return new Date(a, m - 1, j); };
    const jourLisible = iso => versDate(iso).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
    const dateCourte = iso => iso ? versDate(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" }) : "";
    const pluriel = (n, mot, motPluriel) => `${n} ${n > 1 ? (motPluriel || mot + "s") : mot}`;

    /* Petite couverture : couleur du genre + initiale, et la vraie image par-dessus si elle existe */
    function couverture(info, grande = false) {
        const image = info.catalogue && typeof imageCouverture === "function" ? imageCouverture(info.catalogue, grande) : "";
        return `<div class="couverture" data-genre="${slug(info.genre)}" aria-hidden="true">${echapper(initiale(info.titre))}${image}</div>`;
    }

    return {
        PAGES, svg, ICONES,
        echapper, normaliser, slug, enListe, triFr, initiale,
        dateISO, aujourdhui, versDate, jourLisible, dateCourte, pluriel,
        couverture
    };
})();
