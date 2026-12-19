/*
  🏠 Page « Ma pile » : objectifs (année / mois / semaine), livres en cours, pile à lire (PAL)
*/

document.addEventListener("DOMContentLoaded", () => {
    const C = Communaute;
    const e = UI.echapper;
    const zone = document.getElementById("zone");

    // Petit bonjour selon l'heure
    const heure = new Date().getHours();
    const salut = heure < 5 ? "Bonne nuit" : heure < 12 ? "Bonjour" : heure < 18 ? "Bon après-midi" : "Bonsoir";
    const salutation = document.getElementById("salutation");
    C.surChangement(({ profil }) => {
        salutation.textContent = profil ? `${salut}, ${profil.pseudo} ☕` : `${salut} ☕`;
    });

    // ---------------- Objectifs ----------------
    function anneau(valeur, objectif) {
        const r = 34, tour = 2 * Math.PI * r;
        const part = objectif ? Math.min(1, valeur / objectif) : 0;
        return `
            <svg class="anneau" viewBox="0 0 80 80" aria-hidden="true">
                <circle cx="40" cy="40" r="${r}" class="anneau-fond"/>
                <circle cx="40" cy="40" r="${r}" class="anneau-plein" stroke-dasharray="${tour}" stroke-dashoffset="${tour * (1 - part)}"/>
            </svg>`;
    }

    function carteObjectif(libelle, valeur, objectif) {
        let detail;
        if (!objectif) detail = "Pas encore d'objectif";
        else if (valeur >= objectif) detail = "Objectif atteint, bravo !";
        else detail = `Encore ${UI.pluriel(objectif - valeur, "livre")}`;
        return `
            <div class="carte-objectif ${objectif && valeur >= objectif ? "atteint" : ""}">
                <div class="anneau-conteneur">
                    ${anneau(valeur, objectif)}
                    <span class="anneau-valeur">${valeur}${objectif ? `<small>/${objectif}</small>` : ""}</span>
                </div>
                <div>
                    <h3>${libelle}</h3>
                    <p>${detail}</p>
                </div>
            </div>`;
    }

    // ---------------- Rendu ----------------
    function rendu(etat) {
        const p = Suivi.periodes();
        const o = etat.objectifs;
        const nb = periode => Suivi.lusEntre(...p[periode]).length;
        const enCours = etat.livres.filter(l => l.statut === "en_cours");
        const pal = etat.livres.filter(l => l.statut === "a_lire").sort((a, b) => a.cree_le < b.cree_le ? -1 : 1);
        const serie = Suivi.series().actuelle;
        const luAujourdhui = Suivi.joursDeLecture().has(UI.aujourdhui());

        zone.innerHTML = `
            <section class="bloc" aria-labelledby="t-objectifs">
                <div class="bloc-entete">
                    <h2 id="t-objectifs">Mes objectifs de lecture</h2>
                    <button type="button" class="bouton-discret" data-objectifs>Modifier mes objectifs</button>
                </div>
                <div class="objectifs">
                    ${carteObjectif(`En ${new Date().getFullYear()}`, nb("annee"), o.annee)}
                    ${carteObjectif(new Date().toLocaleDateString("fr-FR", { month: "long" }).replace(/^./, c => c.toUpperCase()), nb("mois"), o.mois)}
                    ${carteObjectif("Cette semaine", nb("semaine"), o.semaine)}
                    <div class="carte-objectif carte-serie">
                        <div class="serie-icone" aria-hidden="true">${UI.svg('<path d="M12 3c1 4 5 5.5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-3.5 2-5 1 1 1.5 2 1.5 3 1-1.5 1.5-4 1.5-8z"/>')}</div>
                        <div>
                            <h3>${serie ? `${UI.pluriel(serie, "jour")} d'affilée` : "Pas de série en cours"}</h3>
                            <p>${luAujourdhui ? "Tu as lu aujourd'hui ✓" : "Quelques pages ce soir ?"}</p>
                        </div>
                    </div>
                </div>
            </section>

            <div class="colonnes-pile">
                <section class="bloc" aria-labelledby="t-en-cours">
                    <div class="bloc-entete">
                        <h2 id="t-en-cours">En cours de lecture <span class="compteur">${enCours.length}</span></h2>
                        ${enCours.length ? `<button type="button" class="bouton" data-lecture>
                            ${UI.svg('<path d="M12 5v14"/><path d="M5 12h14"/>')} J'ai lu</button>` : ""}
                    </div>
                    ${enCours.length ? `<ul class="cartes-en-cours">${enCours.map(carteEnCours).join("")}</ul>`
                    : `<div class="vide-doux">
                            <p><strong>Aucun livre en cours.</strong></p>
                            <p>Choisis un livre dans ta PAL et clique sur « Commencer ».</p>
                       </div>`}
                </section>

                <section class="bloc" aria-labelledby="t-pal">
                    <div class="bloc-entete">
                        <h2 id="t-pal">Ma PAL <span class="compteur">${pal.length}</span></h2>
                        <button type="button" class="bouton-contour" data-ajouter>
                            ${UI.svg('<path d="M12 5v14"/><path d="M5 12h14"/>')} Ajouter</button>
                    </div>
                    ${pal.length ? `<ul class="liste-pal-suivi">${pal.map(lignePal).join("")}</ul>`
                    : `<div class="vide-doux">
                            <p><strong>Ta pile à lire est vide.</strong></p>
                            <p>Pioche des idées dans les <a href="recommandations.html">recommandations</a> ou ajoute un livre à la main.</p>
                       </div>`}
                </section>
            </div>`;

        if (typeof chargerCouvertures === "function") chargerCouvertures(zone);
    }

    const carteEnCours = l => `
        <li class="carte-suivi" data-id="${l.id}">
            ${UI.couverture(l)}
            <div class="carte-suivi-infos">
                <h3>${l.catalogue ? `<a href="livre.html?id=${encodeURIComponent(l.livre_id)}">${e(l.titre)}</a>` : e(l.titre)}</h3>
                <p class="livre-auteur">${e(l.auteur)}</p>
                ${Suivi.progression(l)}
                <div class="carte-suivi-actions">
                    <button type="button" class="bouton bouton-petit" data-lire="${l.id}">J'ai lu</button>
                    <button type="button" class="bouton-contour bouton-petit" data-terminer="${l.id}">Terminé !</button>
                    <button type="button" class="bouton-discret bouton-petit" data-modifier="${l.id}" aria-label="Modifier « ${e(l.titre)} »">Modifier</button>
                </div>
            </div>
        </li>`;

    const lignePal = l => `
        <li class="ligne-pal" data-id="${l.id}">
            ${UI.couverture(l)}
            <div class="ligne-pal-infos">
                <p class="ligne-pal-titre">${l.catalogue ? `<a href="livre.html?id=${encodeURIComponent(l.livre_id)}">${e(l.titre)}</a>` : e(l.titre)}</p>
                <p class="ligne-pal-auteur">${e(l.auteur)}${l.categorie !== "Roman" ? ` · <span class="tag-type">${e(l.categorie)}</span>` : ""}</p>
            </div>
            <div class="ligne-pal-actions">
                <button type="button" class="bouton-contour bouton-petit" data-commencer="${l.id}" aria-label="Commencer « ${e(l.titre)} »">Commencer</button>
                <button type="button" class="bouton-icone" data-modifier="${l.id}" aria-label="Modifier « ${e(l.titre)} »">
                    ${UI.svg('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>')}
                </button>
            </div>
        </li>`;

    // ---------------- Actions ----------------
    const livre = id => Suivi.etat.livres.find(l => String(l.id) === String(id));

    zone.addEventListener("click", async ev => {
        const b = ev.target.closest("button");
        if (!b) return;
        try {
            if (b.dataset.objectifs !== undefined) ouvrirObjectifs();
            else if (b.dataset.ajouter !== undefined) Suivi.ouvrirEditeur({ statut: "a_lire" });
            else if (b.dataset.lecture !== undefined) Suivi.ouvrirLecture(null);
            else if (b.dataset.lire) Suivi.ouvrirLecture(livre(b.dataset.lire));
            else if (b.dataset.modifier) Suivi.ouvrirEditeur({ livre: livre(b.dataset.modifier) });
            else if (b.dataset.terminer) {
                b.disabled = true;
                await Suivi.terminer(livre(b.dataset.terminer));
            } else if (b.dataset.commencer) {
                b.disabled = true;
                await Suivi.enregistrer(b.dataset.commencer, { statut: "en_cours", debut: UI.aujourdhui() });
            }
        } catch (erreur) {
            b.disabled = false;
            alert(C.traduireErreur(erreur));
        }
    });

    // ---------------- Fenêtre des objectifs ----------------
    let fenetre = null;
    function ouvrirObjectifs() {
        const o = Suivi.etat.objectifs;
        if (!fenetre) {
            fenetre = document.createElement("dialog");
            fenetre.className = "fenetre";
            fenetre.setAttribute("aria-labelledby", "obj-titre");
            document.body.appendChild(fenetre);
            fenetre.addEventListener("click", ev => { if (ev.target === fenetre) fenetre.close(); });
        }
        fenetre.innerHTML = `
            <form novalidate>
                <div class="fenetre-entete">
                    <h2 id="obj-titre">Mes objectifs</h2>
                    <button type="button" class="bouton-fermer" data-fermer aria-label="Fermer">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>
                    </button>
                </div>
                <p class="aide">Combien de livres veux-tu terminer ? Mets 0 pour ne pas avoir d'objectif.</p>
                <p class="fenetre-message" data-message role="alert"></p>
                <div class="champ-simple"><label for="obj-annee">Par an</label>
                    <input id="obj-annee" name="annee" type="number" inputmode="numeric" min="0" max="1000" value="${o.annee || 0}"></div>
                <div class="champ-simple"><label for="obj-mois">Par mois</label>
                    <input id="obj-mois" name="mois" type="number" inputmode="numeric" min="0" max="200" value="${o.mois || 0}"></div>
                <div class="champ-simple"><label for="obj-semaine">Par semaine</label>
                    <input id="obj-semaine" name="semaine" type="number" inputmode="numeric" min="0" max="100" value="${o.semaine || 0}"></div>
                <div class="fenetre-pied">
                    <span></span>
                    <div class="fenetre-pied-droite">
                        <button type="button" class="bouton-contour" data-fermer>Annuler</button>
                        <button type="submit" class="bouton">Enregistrer</button>
                    </div>
                </div>
            </form>`;
        fenetre.querySelectorAll("[data-fermer]").forEach(b => b.addEventListener("click", () => fenetre.close()));
        const f = fenetre.querySelector("form");
        f.addEventListener("submit", async ev => {
            ev.preventDefault();
            const n = (champ, max) => Math.min(max, Math.max(0, Math.round(Number(champ.value) || 0)));
            try {
                await Suivi.enregistrerObjectifs({ annee: n(f.annee, 1000), mois: n(f.mois, 200), semaine: n(f.semaine, 100) });
                fenetre.close();
            } catch (erreur) {
                const m = fenetre.querySelector("[data-message]");
                m.textContent = C.traduireErreur(erreur);
                m.dataset.type = "erreur";
            }
        });
        fenetre.showModal();
        f.annee.focus();
    }

    Suivi.demarrer(zone, rendu);
});
