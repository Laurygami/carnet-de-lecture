/*
  📖 Suivi de lecture : tout ce qui est partagé entre les pages
    - chargement des livres, des sessions de lecture et des objectifs du membre connecté
    - statistiques (livres lus par période, séries de jours, pages…)
    - liste des succès
    - fenêtres « Ajouter / modifier un livre » et « J'ai lu aujourd'hui »

  Les données sont privées : chaque membre ne voit que les siennes (règles dans Supabase).
*/

const Suivi = (() => {
    const C = Communaute;
    const e = UI.echapper;

    const STATUTS = { a_lire: "À lire", en_cours: "En cours", lu: "Lu", abandonne: "Abandonné" };
    const FORMATS = { papier: "Papier", liseuse: "Liseuse", audio: "Livre audio", ecran: "Écran" };
    const CATEGORIES = ["Roman", "Manga", "BD", "Autre"];

    const catalogue = typeof livres !== "undefined" ? livres : [];
    const parId = new Map(catalogue.map(l => [l.id, l]));
    const genresCatalogue = [...new Set(catalogue.flatMap(l => UI.enListe(l.genre)))].sort(UI.triFr);

    let etat = null;            // { livres, sessions, objectifs }
    const ecouteurs = [];

    // ------------------------------------------------------------------
    //  Données
    // ------------------------------------------------------------------

    /* Complète une ligne de la base avec les infos du catalogue (titre, auteur, genre, couverture) */
    function completer(ligne) {
        const cat = ligne.livre_id ? parId.get(ligne.livre_id) : null;
        return {
            ...ligne,
            titre: cat?.titre || ligne.titre || "Sans titre",
            auteur: cat?.auteur || ligne.auteur || "",
            genre: (cat ? UI.enListe(cat.genre)[0] : ligne.genre) || "Sans genre",
            categorie: cat ? (cat.type || "Roman") : (ligne.categorie || "Roman"),
            catalogue: cat || null
        };
    }

    async function charger(forcer = false) {
        if (!C.profil) { etat = null; return null; }
        if (etat && !forcer) return etat;
        const uid = C.profil.id;
        const [a, b, c] = await Promise.all([
            C.client.from("suivi").select("*").eq("membre", uid).order("maj_le", { ascending: false }),
            C.client.from("sessions_lecture").select("*").eq("membre", uid).order("jour", { ascending: true }),
            C.client.from("objectifs").select("*").eq("membre", uid).maybeSingle()
        ]);
        const erreur = a.error || b.error || c.error;
        if (erreur) throw erreur;
        etat = {
            livres: a.data.map(completer),
            sessions: b.data,
            objectifs: c.data || { annee: 0, mois: 0, semaine: 0 }
        };
        return etat;
    }

    const surMaj = fonction => ecouteurs.push(fonction);
    async function rafraichir() {
        await charger(true);
        ecouteurs.forEach(f => f(etat));
    }

    const trouverParCatalogue = livreId => etat?.livres.find(l => l.livre_id === livreId) || null;

    async function enregistrer(id, champs) {
        const requete = id
            ? C.client.from("suivi").update(champs).eq("id", id)
            : C.client.from("suivi").insert({ ...champs, membre: C.profil.id });
        const { error } = await requete;
        if (error) throw error;
        await rafraichir();
    }

    async function supprimer(id) {
        const { error } = await C.client.from("suivi").delete().eq("id", id);
        if (error) throw error;
        await rafraichir();
    }

    /* Ajout rapide d'un livre du catalogue (bouton « + PAL », « Je le lis »…) */
    async function ajouterDuCatalogue(livreId, statut = "a_lire") {
        const cat = parId.get(livreId);
        const champs = { livre_id: livreId, titre: cat?.titre || null, statut };
        if (statut === "en_cours") champs.debut = UI.aujourdhui();
        if (statut === "lu") champs.fin = UI.aujourdhui();
        const existant = trouverParCatalogue(livreId);
        await enregistrer(existant?.id || null, champs);
    }

    async function noterLecture(livre, pages, jour) {
        const { error } = await C.client.from("sessions_lecture").insert({ suivi_id: livre.id, pages, jour });
        if (error) throw error;
        let page = (livre.page_actuelle || 0) + pages;
        if (livre.pages) page = Math.min(page, livre.pages);
        const champs = { page_actuelle: page };
        if (livre.statut === "a_lire") { champs.statut = "en_cours"; champs.debut = livre.debut || jour; }
        const { error: e2 } = await C.client.from("suivi").update(champs).eq("id", livre.id);
        if (e2) throw e2;
        await rafraichir();
    }

    async function supprimerSession(id) {
        const { error } = await C.client.from("sessions_lecture").delete().eq("id", id);
        if (error) throw error;
        await rafraichir();
    }

    async function enregistrerObjectifs(o) {
        const { error } = await C.client.from("objectifs")
            .upsert({ membre: C.profil.id, annee: o.annee, mois: o.mois, semaine: o.semaine }, { onConflict: "membre" });
        if (error) throw error;
        await rafraichir();
    }

    // ------------------------------------------------------------------
    //  Statistiques
    // ------------------------------------------------------------------

    function periodes(date = new Date()) {
        const a = date.getFullYear(), m = date.getMonth();
        const lundi = new Date(a, m, date.getDate() - ((date.getDay() + 6) % 7));
        const dimanche = new Date(lundi.getFullYear(), lundi.getMonth(), lundi.getDate() + 6);
        return {
            annee: [`${a}-01-01`, `${a}-12-31`],
            mois: [UI.dateISO(new Date(a, m, 1)), UI.dateISO(new Date(a, m + 1, 0))],
            semaine: [UI.dateISO(lundi), UI.dateISO(dimanche)]
        };
    }

    const lus = () => etat.livres.filter(l => l.statut === "lu");
    const lusEntre = (debut, fin) => lus().filter(l => l.fin && l.fin >= debut && l.fin <= fin);

    /* Pages lues par jour : sessions notées */
    function pagesParJour() {
        const parJour = {};
        etat.sessions.forEach(s => { parJour[s.jour] = (parJour[s.jour] || 0) + s.pages; });
        return parJour;
    }

    /* Jours où l'on a lu (une session, ou un livre terminé ce jour-là) */
    function joursDeLecture() {
        const jours = new Set(etat.sessions.filter(s => s.pages > 0).map(s => s.jour));
        lus().forEach(l => l.fin && jours.add(l.fin));
        return jours;
    }

    function series() {
        const jours = joursDeLecture();
        const tries = [...jours].sort();
        let max = 0, courante = 0, precedent = null;
        tries.forEach(j => {
            const d = UI.versDate(j);
            courante = precedent && (d - precedent) / 86400000 === 1 ? courante + 1 : 1;
            max = Math.max(max, courante);
            precedent = d;
        });
        // Série actuelle : jours consécutifs jusqu'à aujourd'hui (ou hier, si on n'a pas encore lu aujourd'hui)
        let actuelle = 0;
        const d = new Date();
        if (!jours.has(UI.dateISO(d))) d.setDate(d.getDate() - 1);
        while (jours.has(UI.dateISO(d))) { actuelle++; d.setDate(d.getDate() - 1); }
        return { actuelle, max };
    }

    function pagesTotales() {
        return etat.livres.reduce((total, l) => total + (l.statut === "lu" ? (l.pages || l.page_actuelle || 0) : (l.page_actuelle || 0)), 0);
    }

    /* Meilleur mois / meilleure année par rapport aux objectifs actuels */
    function objectifAtteintUneFois(type) {
        const o = etat.objectifs[type];
        if (!o) return { valeur: 0, max: 1 };
        const comptes = {};
        lus().forEach(l => {
            if (!l.fin) return;
            const cle = type === "annee" ? l.fin.slice(0, 4) : l.fin.slice(0, 7);
            comptes[cle] = (comptes[cle] || 0) + 1;
        });
        return { valeur: Math.max(0, ...Object.values(comptes)), max: o };
    }

    function stats() {
        const livresLus = lus();
        const s = series();
        return {
            lus: livresLus.length,
            enCours: etat.livres.filter(l => l.statut === "en_cours").length,
            aLire: etat.livres.filter(l => l.statut === "a_lire").length,
            pages: pagesTotales(),
            genres: new Set(livresLus.map(l => l.genre).filter(g => g !== "Sans genre")).size,
            bullesCases: livresLus.filter(l => l.categorie === "Manga" || l.categorie === "BD").length,
            plusGros: Math.max(0, ...livresLus.map(l => l.pages || 0)),
            notes: etat.livres.filter(l => l.note).length,
            formats: new Set(livresLus.map(l => l.format).filter(Boolean)).size,
            serieActuelle: s.actuelle,
            serieMax: s.max,
            objectifMois: objectifAtteintUneFois("mois"),
            objectifAnnee: objectifAtteintUneFois("annee")
        };
    }

    // ------------------------------------------------------------------
    //  Succès (icône, titre, description, progression)
    // ------------------------------------------------------------------
    const I = {
        livre: '<path d="M4 19.5V5a2 2 0 0 1 2-2h13v16H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M8 7h7"/>',
        pile: '<path d="M4 7h16"/><path d="M5 12h14"/><path d="M3 17h18"/><path d="M6 7V4.5h12V7"/><path d="M4 17v2.5h16V17"/>',
        couronne: '<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/>',
        feuilles: '<path d="M6 3h9l3 3v15H6z"/><path d="M14 3v4h4"/><path d="M9 12h6"/><path d="M9 16h6"/>',
        flamme: '<path d="M12 3c1 4 5 5.5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-3.5 2-5 1 1 1.5 2 1.5 3 1-1.5 1.5-4 1.5-8z"/>',
        boussole: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
        bulle: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8"/><path d="M8 12h5"/>',
        poids: '<path d="M7 8h10l3 12H4z"/><circle cx="12" cy="5.5" r="2.5"/>',
        plume: '<path d="M20 4C10 4 6 10 5 19"/><path d="M20 4c0 8-5 12-12 12"/><path d="M5 19l-2 2"/>',
        tour: '<path d="M6 21V9l6-5 6 5v12"/><path d="M10 21v-5h4v5"/><path d="M9 11h6"/>',
        cible: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
        trophee: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4"/><path d="M16 6h3a3 3 0 0 1-3 4"/><path d="M12 13v4"/><path d="M8 21h8"/><path d="M9.5 17h5"/>',
        casque: '<path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="14" width="4" height="6" rx="1.5"/><rect x="17" y="14" width="4" height="6" rx="1.5"/>',
        lune: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
        tasse: '<path d="M4 9h12v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M16 11h1.5a2.5 2.5 0 0 1 0 5H16"/><path d="M8 3c0 1.5 1 1.5 1 3"/><path d="M12 3c0 1.5 1 1.5 1 3"/>'
    };

    const SUCCES = [
        { id: "premier",   couleur: "terracotta", icone: I.livre,    titre: "Premier chapitre",       texte: "Terminer ton premier livre",           cle: "lus",          objectif: 1 },
        { id: "lus5",      couleur: "terracotta", icone: I.pile,     titre: "Petite pile",            texte: "Terminer 5 livres",                    cle: "lus",          objectif: 5 },
        { id: "lus10",     couleur: "terracotta", icone: I.tour,     titre: "Rat de bibliothèque",    texte: "Terminer 10 livres",                   cle: "lus",          objectif: 10 },
        { id: "lus25",     couleur: "miel",       icone: I.couronne, titre: "Dévore-livres",          texte: "Terminer 25 livres",                   cle: "lus",          objectif: 25 },
        { id: "lus50",     couleur: "miel",       icone: I.trophee,  titre: "Bibliothèque vivante",   texte: "Terminer 50 livres",                   cle: "lus",          objectif: 50 },
        { id: "lus100",    couleur: "prune",      icone: I.trophee,  titre: "Légende des étagères",   texte: "Terminer 100 livres",                  cle: "lus",          objectif: 100 },
        { id: "pages1000", couleur: "sauge",      icone: I.feuilles, titre: "Mille pages",            texte: "Lire 1 000 pages",                     cle: "pages",        objectif: 1000 },
        { id: "pages5000", couleur: "sauge",      icone: I.feuilles, titre: "Tourneuse de pages",     texte: "Lire 5 000 pages",                     cle: "pages",        objectif: 5000 },
        { id: "pages10k",  couleur: "prune",      icone: I.feuilles, titre: "Dix mille pages",        texte: "Lire 10 000 pages",                    cle: "pages",        objectif: 10000 },
        { id: "serie3",    couleur: "terracotta", icone: I.flamme,   titre: "Bonne habitude",         texte: "Lire 3 jours d'affilée",               cle: "serieMax",     objectif: 3 },
        { id: "serie7",    couleur: "miel",       icone: I.flamme,   titre: "Une semaine au chaud",   texte: "Lire 7 jours d'affilée",               cle: "serieMax",     objectif: 7 },
        { id: "serie30",   couleur: "prune",      icone: I.flamme,   titre: "Rituel du soir",         texte: "Lire 30 jours d'affilée",              cle: "serieMax",     objectif: 30 },
        { id: "genres3",   couleur: "sauge",      icone: I.boussole, titre: "Curiosité",              texte: "Lire 3 genres différents",             cle: "genres",       objectif: 3 },
        { id: "genres6",   couleur: "sauge",      icone: I.boussole, titre: "Tour des genres",        texte: "Lire 6 genres différents",             cle: "genres",       objectif: 6 },
        { id: "bulles",    couleur: "miel",       icone: I.bulle,    titre: "Bulles et cases",        texte: "Lire 5 mangas ou BD",                  cle: "bullesCases",  objectif: 5 },
        { id: "pave",      couleur: "terracotta", icone: I.poids,    titre: "Le pavé",                texte: "Terminer un livre de 500 pages ou plus", cle: "plusGros",   objectif: 500 },
        { id: "plume",     couleur: "prune",      icone: I.plume,    titre: "Plume critique",         texte: "Donner une note à 5 livres",           cle: "notes",        objectif: 5 },
        { id: "formats",   couleur: "sauge",      icone: I.casque,   titre: "Touche-à-tout",          texte: "Lire dans 3 formats différents",       cle: "formats",      objectif: 3 },
        { id: "pal10",     couleur: "miel",       icone: I.tasse,    titre: "PAL bien garnie",        texte: "Avoir 10 livres à lire",               cle: "aLire",        objectif: 10 },
        { id: "objmois",   couleur: "sauge",      icone: I.cible,    titre: "Objectif du mois",       texte: "Atteindre ton objectif sur un mois",   cle: "objectifMois" },
        { id: "objannee",  couleur: "prune",      icone: I.lune,     titre: "Objectif de l'année",    texte: "Atteindre ton objectif sur une année", cle: "objectifAnnee" }
    ];

    function succes() {
        const s = stats();
        return SUCCES.map(def => {
            let valeur = s[def.cle], max = def.objectif;
            if (typeof valeur === "object") { max = valeur.max; valeur = valeur.valeur; }
            const obtenu = max > 0 && valeur >= max && !(def.cle.startsWith("objectif") && !etat.objectifs[def.cle === "objectifMois" ? "mois" : "annee"]);
            return { ...def, valeur: Math.min(valeur, max), max, obtenu };
        });
    }

    const iconeSucces = (def, taille = 30) =>
        `<svg width="${taille}" height="${taille}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${def.icone}</svg>`;

    // ------------------------------------------------------------------
    //  Petits morceaux d'interface
    // ------------------------------------------------------------------

    const etiquetteStatut = l => `<span class="statut statut-${l.statut}">${STATUTS[l.statut]}</span>`;
    const etoiles = note => note
        ? `<span class="etoiles" role="img" aria-label="Note : ${note} sur 5">${"★".repeat(note)}<span class="etoiles-vides">${"★".repeat(5 - note)}</span></span>`
        : "";
    const progression = l => {
        if (!l.pages) return l.page_actuelle ? `<p class="progression-texte">Page ${l.page_actuelle}</p>` : "";
        const pct = Math.round(Math.min(100, (l.page_actuelle || 0) / l.pages * 100));
        return `
            <div class="progression" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}" aria-label="Avancement">
                <span style="width:${pct}%"></span>
            </div>
            <p class="progression-texte">Page ${l.page_actuelle || 0} sur ${l.pages} · ${pct} %</p>`;
    };

    /* Message affiché aux visiteurs non connectés / si la base n'est pas branchée */
    function invitation(zone, titre, texte) {
        zone.innerHTML = `
            <div class="carte-invitation">
                <div class="invitation-illustration" aria-hidden="true">${UI.svg(I.tasse)}</div>
                <h2>${titre}</h2>
                <p>${texte}</p>
                <div class="invitation-actions">
                    <button type="button" class="bouton" data-connexion>Se connecter</button>
                    <button type="button" class="bouton-contour" data-inscription>Créer un compte</button>
                </div>
                <p class="note-discrete-petite">Pas envie ? Tu peux quand même parcourir les <a href="recommandations.html">recommandations</a>.</p>
            </div>`;
        zone.querySelector("[data-connexion]").addEventListener("click", () => C.ouvrirCompte("connexion"));
        zone.querySelector("[data-inscription]").addEventListener("click", () => C.ouvrirCompte("inscription"));
    }

    /*
      Démarre une page de suivi : attend de savoir qui est connecté, charge les données,
      puis appelle rendu(etat) — et à nouveau après chaque modification.
    */
    function demarrer(zone, rendu, textes = {}) {
        if (!C.actif) {
            zone.innerHTML = `<p class="note-discrete">${e(C.raisonInactif)}</p>`;
            return;
        }
        zone.innerHTML = `<p class="chargement" role="status">Chargement…</p>`;
        surMaj(etatNeuf => rendu(etatNeuf));
        C.surChangement(async ({ profil }) => {
            if (!C.pret) return;
            if (!profil) {
                invitation(zone, textes.titre || "Ton carnet t'attend", textes.texte ||
                    "Crée un compte gratuit pour suivre tes lectures, tes objectifs et ta pile à lire, sur ton téléphone comme sur ton ordinateur.");
                return;
            }
            try {
                rendu(await charger(true));
            } catch (erreur) {
                zone.innerHTML = `<p class="note-discrete" role="alert">${e(C.traduireErreur(erreur))}</p>`;
            }
        });
    }

    // ------------------------------------------------------------------
    //  Fenêtre « Ajouter / modifier un livre »
    // ------------------------------------------------------------------
    let fenetreLivre = null;

    function creerFenetreLivre() {
        const d = document.createElement("dialog");
        d.className = "fenetre fenetre-large";
        d.setAttribute("aria-labelledby", "fl-titre-fenetre");
        d.innerHTML = `
            <form method="dialog" class="formulaire-livre" novalidate>
                <div class="fenetre-entete">
                    <h2 id="fl-titre-fenetre">Ajouter un livre</h2>
                    <button type="button" class="bouton-fermer" data-fermer aria-label="Fermer">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>
                    </button>
                </div>
                <p class="fenetre-message" data-message role="alert"></p>

                <div data-bloc-catalogue class="fl-catalogue"></div>

                <div data-bloc-libre>
                    <div class="champ-simple">
                        <label for="fl-titre">Titre <span class="aide">(obligatoire)</span></label>
                        <input id="fl-titre" name="titre" maxlength="200" autocomplete="off">
                    </div>
                    <div class="grille-2">
                        <div class="champ-simple">
                            <label for="fl-auteur">Auteur ou autrice</label>
                            <input id="fl-auteur" name="auteur" maxlength="150" autocomplete="off">
                        </div>
                        <div class="champ-simple">
                            <label for="fl-categorie">Type</label>
                            <select id="fl-categorie" name="categorie">${CATEGORIES.map(c => `<option>${c}</option>`).join("")}</select>
                        </div>
                    </div>
                    <div class="champ-simple">
                        <label for="fl-genre">Genre <span class="aide">(choisis ou écris le tien)</span></label>
                        <input id="fl-genre" name="genre" list="fl-genres" maxlength="60" autocomplete="off">
                        <datalist id="fl-genres">${genresCatalogue.map(g => `<option value="${e(g)}">`).join("")}</datalist>
                    </div>
                </div>

                <fieldset class="choix-format">
                    <legend>Où en es-tu ?</legend>
                    <div class="pastilles-choix">
                        ${Object.entries(STATUTS).map(([v, t]) => `
                            <label class="pastille-choix"><input type="radio" name="statut" value="${v}"><span>${t}</span></label>`).join("")}
                    </div>
                </fieldset>

                <div class="grille-2">
                    <div class="champ-simple">
                        <label for="fl-pages">Nombre de pages</label>
                        <input id="fl-pages" name="pages" type="number" inputmode="numeric" min="1" max="20000">
                    </div>
                    <div class="champ-simple" data-bloc-page>
                        <label for="fl-page">Page actuelle</label>
                        <input id="fl-page" name="page_actuelle" type="number" inputmode="numeric" min="0" max="20000">
                    </div>
                </div>

                <div class="grille-2">
                    <div class="champ-simple" data-bloc-debut>
                        <label for="fl-debut">Commencé le</label>
                        <input id="fl-debut" name="debut" type="date">
                    </div>
                    <div class="champ-simple" data-bloc-fin>
                        <label for="fl-fin">Terminé le</label>
                        <input id="fl-fin" name="fin" type="date">
                    </div>
                </div>

                <fieldset class="choix-format">
                    <legend>Format <span class="aide">(facultatif)</span></legend>
                    <div class="pastilles-choix">
                        <label class="pastille-choix"><input type="radio" name="format" value=""><span>Non précisé</span></label>
                        ${Object.entries(FORMATS).map(([v, t]) => `
                            <label class="pastille-choix"><input type="radio" name="format" value="${v}"><span>${t}</span></label>`).join("")}
                    </div>
                </fieldset>

                <fieldset class="choix-note">
                    <legend>Ma note <span class="aide">(facultatif)</span></legend>
                    <div class="notes-etoiles">
                        <label class="note-aucune"><input type="radio" name="note" value=""><span>Aucune</span></label>
                        ${[1, 2, 3, 4, 5].map(n => `
                            <label class="note-etoile"><input type="radio" name="note" value="${n}"><span aria-hidden="true">★</span><span class="visuellement-cache">${n} sur 5</span></label>`).join("")}
                    </div>
                </fieldset>

                <div class="fenetre-pied">
                    <button type="button" class="lien lien-danger" data-supprimer hidden>Retirer de ma librairie</button>
                    <div class="fenetre-pied-droite">
                        <button type="button" class="bouton-contour" data-fermer>Annuler</button>
                        <button type="submit" class="bouton">Enregistrer</button>
                    </div>
                </div>
            </form>`;
        document.body.appendChild(d);

        const f = d.querySelector("form");
        d.querySelectorAll("[data-fermer]").forEach(b => b.addEventListener("click", () => d.close()));
        d.addEventListener("click", ev => { if (ev.target === d) d.close(); });   // clic à côté

        const majVisibilite = () => {
            const statut = f.statut.value;
            d.querySelector("[data-bloc-page]").hidden = statut !== "en_cours";
            d.querySelector("[data-bloc-fin]").hidden = statut !== "lu" && statut !== "abandonne";
            d.querySelector("[data-bloc-debut]").hidden = statut === "a_lire";
        };
        f.addEventListener("change", ev => {
            if (ev.target.name !== "statut") return;
            const statut = f.statut.value;
            if (statut === "en_cours" && !f.debut.value) f.debut.value = UI.aujourdhui();
            if (statut === "lu" && !f.fin.value) f.fin.value = UI.aujourdhui();
            majVisibilite();
        });

        d.majVisibilite = majVisibilite;
        return d;
    }

    /*
      ouvrirEditeur({ livre })          → modifier un livre de la librairie
      ouvrirEditeur({ livreId, statut }) → ajouter un livre du catalogue
      ouvrirEditeur({ statut })          → ajouter un livre à la main
    */
    function ouvrirEditeur({ livre = null, livreId = null, statut = "a_lire", titre = "", auteur = "", categorie = "Roman" } = {}) {
        fenetreLivre ??= creerFenetreLivre();
        const d = fenetreLivre;
        const f = d.querySelector("form");
        const message = d.querySelector("[data-message]");
        message.textContent = "";
        message.removeAttribute("data-type");
        f.reset();

        if (!livre && livreId) livre = trouverParCatalogue(livreId);
        const cat = livre?.catalogue || (livreId ? parId.get(livreId) : null);

        d.querySelector("#fl-titre-fenetre").textContent = livre ? "Modifier mon suivi" : "Ajouter un livre";
        d.querySelector("[data-supprimer]").hidden = !livre;

        const blocCat = d.querySelector("[data-bloc-catalogue]");
        d.querySelector("[data-bloc-libre]").hidden = !!cat;
        blocCat.hidden = !cat;
        if (cat) {
            const info = completer({ livre_id: cat.id });
            blocCat.innerHTML = `${UI.couverture(info)}<div><strong>${e(info.titre)}</strong><br><span class="aide">${e(info.auteur)} · ${e(info.genre)}</span></div>`;
            if (typeof chargerCouvertures === "function") chargerCouvertures(blocCat);
        }

        const v = livre || { statut, titre, auteur, categorie };
        f.titre.value = v.titre && !cat ? v.titre : "";
        f.auteur.value = !cat ? (v.auteur || "") : "";
        f.categorie.value = !cat ? (v.categorie || "Roman") : "Roman";
        f.genre.value = !cat && v.genre && v.genre !== "Sans genre" ? v.genre : "";
        f.pages.value = v.pages || "";
        f.page_actuelle.value = v.page_actuelle || "";
        f.debut.value = v.debut || (v.statut === "en_cours" ? UI.aujourdhui() : "");
        f.fin.value = v.fin || (v.statut === "lu" ? UI.aujourdhui() : "");
        f.querySelector(`input[name="statut"][value="${v.statut}"]`).checked = true;
        f.querySelector(`input[name="format"][value="${v.format || ""}"]`).checked = true;
        f.querySelector(`input[name="note"][value="${v.note || ""}"]`).checked = true;
        d.majVisibilite();

        f.onsubmit = async ev => {
            ev.preventDefault();
            const nombre = champ => champ.value === "" ? null : Math.max(0, Math.round(Number(champ.value)));
            const statutChoisi = f.statut.value;
            const champs = {
                statut: statutChoisi,
                pages: nombre(f.pages) || null,
                format: f.format.value || null,
                note: f.note.value ? Number(f.note.value) : null,
                debut: statutChoisi === "a_lire" ? null : (f.debut.value || null),
                fin: statutChoisi === "lu" || statutChoisi === "abandonne" ? (f.fin.value || null) : null
            };
            champs.page_actuelle = statutChoisi === "lu" && champs.pages ? champs.pages : (nombre(f.page_actuelle) || 0);
            if (champs.pages && champs.page_actuelle > champs.pages) champs.page_actuelle = champs.pages;

            if (cat) {
                champs.livre_id = cat.id;
                champs.titre = cat.titre;
            } else {
                champs.titre = f.titre.value.trim();
                champs.auteur = f.auteur.value.trim() || null;
                champs.genre = f.genre.value.trim() || null;
                champs.categorie = f.categorie.value;
                if (!champs.titre) {
                    message.textContent = "Indique au moins le titre du livre.";
                    message.dataset.type = "erreur";
                    f.titre.focus();
                    return;
                }
            }
            if (champs.debut && champs.fin && champs.fin < champs.debut) {
                message.textContent = "La date de fin est avant la date de début.";
                message.dataset.type = "erreur";
                return;
            }

            const bouton = f.querySelector('button[type="submit"]');
            bouton.disabled = true;
            try {
                await enregistrer(livre?.id || null, champs);
                d.close();
            } catch (erreur) {
                message.textContent = C.traduireErreur(erreur);
                message.dataset.type = "erreur";
            } finally {
                bouton.disabled = false;
            }
        };

        d.querySelector("[data-supprimer]").onclick = async () => {
            if (!confirm(`Retirer « ${livre.titre} » de ta librairie ? Ses lectures notées dans le calendrier seront aussi effacées.`)) return;
            try {
                await supprimer(livre.id);
                d.close();
            } catch (erreur) {
                message.textContent = C.traduireErreur(erreur);
                message.dataset.type = "erreur";
            }
        };

        d.showModal();
        (cat ? f.querySelector('input[name="statut"]:checked') : f.titre).focus();
    }

    // ------------------------------------------------------------------
    //  Fenêtre « J'ai lu »
    // ------------------------------------------------------------------
    let fenetreLecture = null;

    function ouvrirLecture(livre, jourParDefaut = UI.aujourdhui()) {
        if (!fenetreLecture) {
            fenetreLecture = document.createElement("dialog");
            fenetreLecture.className = "fenetre";
            fenetreLecture.setAttribute("aria-labelledby", "lec-titre");
            document.body.appendChild(fenetreLecture);
            fenetreLecture.addEventListener("click", ev => { if (ev.target === fenetreLecture) fenetreLecture.close(); });
        }
        const d = fenetreLecture;
        const enCours = etat.livres.filter(l => l.statut === "en_cours" || l.statut === "a_lire" || l.id === livre?.id);
        d.innerHTML = `
            <form class="formulaire-lecture" novalidate>
                <div class="fenetre-entete">
                    <h2 id="lec-titre">J'ai lu</h2>
                    <button type="button" class="bouton-fermer" data-fermer aria-label="Fermer">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>
                    </button>
                </div>
                <p class="fenetre-message" data-message role="alert"></p>
                ${livre ? `<p class="lecture-livre"><strong>${e(livre.titre)}</strong>${livre.pages ? ` <span class="aide">— page ${livre.page_actuelle || 0} sur ${livre.pages}</span>` : ""}</p>`
                : `<div class="champ-simple">
                        <label for="lec-livre">Livre</label>
                        <select id="lec-livre" name="livre">
                            ${enCours.length ? enCours.map(l => `<option value="${l.id}">${e(l.titre)}${l.statut === "a_lire" ? " (à lire)" : ""}</option>`).join("") : '<option value="">Aucun livre en cours</option>'}
                        </select>
                   </div>`}
                <div class="grille-2">
                    <div class="champ-simple">
                        <label for="lec-pages">Pages lues</label>
                        <input id="lec-pages" name="pages" type="number" inputmode="numeric" min="1" max="5000" required>
                    </div>
                    <div class="champ-simple">
                        <label for="lec-jour">Le</label>
                        <input id="lec-jour" name="jour" type="date" value="${jourParDefaut}" max="${UI.aujourdhui()}">
                    </div>
                </div>
                <div class="fenetre-pied">
                    <span></span>
                    <div class="fenetre-pied-droite">
                        <button type="button" class="bouton-contour" data-fermer>Annuler</button>
                        <button type="submit" class="bouton">Noter</button>
                    </div>
                </div>
            </form>`;
        d.querySelectorAll("[data-fermer]").forEach(b => b.addEventListener("click", () => d.close()));
        const f = d.querySelector("form");
        const message = d.querySelector("[data-message]");
        f.addEventListener("submit", async ev => {
            ev.preventDefault();
            const cible = livre || etat.livres.find(l => String(l.id) === f.livre.value);
            const pages = Math.round(Number(f.pages.value));
            if (!cible) { message.textContent = "Ajoute d'abord un livre à ta pile."; message.dataset.type = "erreur"; return; }
            if (!pages || pages < 1) { message.textContent = "Indique le nombre de pages lues."; message.dataset.type = "erreur"; f.pages.focus(); return; }
            const bouton = f.querySelector('button[type="submit"]');
            bouton.disabled = true;
            try {
                await noterLecture(cible, pages, f.jour.value || UI.aujourdhui());
                d.close();
                const maj = etat.livres.find(l => l.id === cible.id);
                if (maj && maj.pages && maj.page_actuelle >= maj.pages && maj.statut !== "lu" &&
                    confirm(`Bravo, tu as atteint la dernière page de « ${maj.titre} » ! Le marquer comme lu ?`)) {
                    await enregistrer(maj.id, { statut: "lu", fin: f.jour.value || UI.aujourdhui() });
                }
            } catch (erreur) {
                message.textContent = C.traduireErreur(erreur);
                message.dataset.type = "erreur";
            } finally {
                bouton.disabled = false;
            }
        });
        d.showModal();
        f.pages.focus();
    }

    async function terminer(livre) {
        await enregistrer(livre.id, { statut: "lu", fin: UI.aujourdhui(), page_actuelle: livre.pages || livre.page_actuelle || 0 });
    }

    return {
        STATUTS, FORMATS, CATEGORIES,
        get etat() { return etat; },
        completer, charger, rafraichir, surMaj, demarrer, trouverParCatalogue,
        enregistrer, supprimer, ajouterDuCatalogue, noterLecture, supprimerSession, enregistrerObjectifs, terminer,
        periodes, lusEntre, pagesParJour, joursDeLecture, series, stats, succes, iconeSucces,
        etiquetteStatut, etoiles, progression,
        ouvrirEditeur, ouvrirLecture
    };
})();
