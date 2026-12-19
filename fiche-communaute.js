/*
  💬 Partie « membres » d'une fiche livre :
    - « Mon suivi » : ajouter le livre à sa PAL, le commencer, le noter comme lu (+ format, note…)
    - « Lu par les membres » : nombre de lectures par format (totaux anonymes)
    - « Commentaires » : liste + formulaire

  Utilisé par livre.html : afficherCommunauteFiche(livreId, conteneur)
*/

function afficherCommunauteFiche(livreId, conteneur) {
    const C = Communaute;
    const e = C.echapper;

    // Pas encore configuré : on n'affiche rien (le carnet reste un simple carnet)
    if (!C.configure) return;

    const zone = document.createElement("div");
    zone.className = "zone-communaute";
    conteneur.appendChild(zone);

    if (!C.actif) {
        zone.innerHTML = `<p class="note-discrete">${e(C.raisonInactif)}</p>`;
        return;
    }

    zone.innerHTML = `
        <section class="fiche-bloc mon-suivi" aria-labelledby="t-suivi">
            <h2 id="t-suivi">Mon suivi</h2>
            <div data-mon-suivi aria-live="polite"></div>
        </section>

        <section class="fiche-bloc" aria-labelledby="t-lectures">
            <h2 id="t-lectures">Lu par les membres</h2>
            <ul class="compteurs-formats" data-compteurs></ul>
        </section>

        <section class="fiche-bloc" aria-labelledby="t-commentaires">
            <h2 id="t-commentaires">Commentaires <span class="compteur" data-nb-commentaires></span></h2>
            <ol class="liste-commentaires" data-commentaires aria-live="polite"></ol>
            <div data-formulaire-commentaire></div>
        </section>
    `;

    const zSuivi = zone.querySelector("[data-mon-suivi]");
    const zCompteurs = zone.querySelector("[data-compteurs]");
    const zListe = zone.querySelector("[data-commentaires]");
    const zNb = zone.querySelector("[data-nb-commentaires]");
    const zFormulaire = zone.querySelector("[data-formulaire-commentaire]");

    let commentaires = [];

    // ---------------- Mon suivi ----------------

    function dessinerSuivi() {
        if (!C.profil) {
            zSuivi.innerHTML = `
                <p class="invitation">
                    <button type="button" class="lien" data-connexion>Connecte-toi</button>
                    pour ajouter ce livre à ta pile, suivre ta lecture et indiquer ton format.
                </p>`;
            return;
        }
        const l = Suivi.etat && Suivi.trouverParCatalogue(livreId);
        if (!l) {
            zSuivi.innerHTML = `
                <p class="aide">Ce livre n'est pas encore dans ta librairie.</p>
                <div class="actions-suivi">
                    <button type="button" class="bouton" data-statut="a_lire">Ajouter à ma PAL</button>
                    <button type="button" class="bouton-contour" data-statut="en_cours">Je le lis</button>
                    <button type="button" class="bouton-contour" data-statut="lu">Je l'ai lu</button>
                </div>`;
            return;
        }
        zSuivi.innerHTML = `
            <div class="suivi-resume">
                ${Suivi.etiquetteStatut(l)}
                ${l.format ? `<span class="tag-type">${Suivi.FORMATS[l.format]}</span>` : ""}
                ${Suivi.etoiles(l.note)}
            </div>
            ${l.statut === "en_cours" ? Suivi.progression(l) : ""}
            ${l.statut === "lu" && l.fin ? `<p class="aide">Terminé le ${UI.dateCourte(l.fin)}</p>` : ""}
            <div class="actions-suivi">
                ${l.statut === "a_lire" ? `<button type="button" class="bouton" data-commencer>Commencer</button>` : ""}
                ${l.statut === "en_cours" ? `<button type="button" class="bouton" data-lire>J'ai lu</button>
                                            <button type="button" class="bouton-contour" data-terminer>Terminé !</button>` : ""}
                <button type="button" class="bouton-contour" data-modifier>${l.statut === "lu" && !l.format ? "Ajouter format et note" : "Modifier"}</button>
            </div>`;
    }

    async function chargerSuivi() {
        if (C.profil) {
            try { await Suivi.charger(true); }
            catch (erreur) { zSuivi.innerHTML = `<p class="note-discrete">${e(C.traduireErreur(erreur))}</p>`; return; }
        }
        dessinerSuivi();
    }

    // ---------------- Formats (totaux anonymes) ----------------

    async function chargerFormats() {
        const { data, error } = await C.client.rpc("formats_du_livre", { p_livre: livreId });
        const lignes = error ? [] : (data || []);
        const total = lignes.reduce((t, l) => t + Number(l.nombre), 0);
        zCompteurs.innerHTML = Object.entries(Suivi.FORMATS).map(([cle, libelle]) => {
            const n = Number(lignes.find(l => l.format === cle)?.nombre || 0);
            return `<li class="${n ? "" : "vide"}"><span>${libelle}</span> <strong>${n}</strong></li>`;
        }).join("") + (total ? "" : `<li class="aucun">Personne ne l'a encore indiqué.</li>`);
    }

    Suivi.surMaj(() => { dessinerSuivi(); chargerFormats(); });

    zSuivi.addEventListener("click", async event => {
        const b = event.target.closest("button");
        if (!b || b.dataset.connexion !== undefined) return;
        const l = Suivi.trouverParCatalogue(livreId);
        try {
            if (b.dataset.statut) {
                if (b.dataset.statut === "lu") { Suivi.ouvrirEditeur({ livreId, statut: "lu" }); return; }
                b.disabled = true;
                await Suivi.ajouterDuCatalogue(livreId, b.dataset.statut);
            }
            else if (b.dataset.commencer !== undefined) { b.disabled = true; await Suivi.enregistrer(l.id, { statut: "en_cours", debut: UI.aujourdhui() }); }
            else if (b.dataset.lire !== undefined) Suivi.ouvrirLecture(l);
            else if (b.dataset.terminer !== undefined) { b.disabled = true; await Suivi.terminer(l); Suivi.ouvrirEditeur({ livre: Suivi.trouverParCatalogue(livreId) }); }
            else if (b.dataset.modifier !== undefined) Suivi.ouvrirEditeur({ livre: l });
        } catch (erreur) {
            b.disabled = false;
            alert(C.traduireErreur(erreur));
        }
    });

    // ---------------- Commentaires ----------------

    async function chargerCommentaires() {
        const { data, error } = await C.client.from("commentaires")
            .select("id, texte, cree_le, auteur, profils(pseudo)")
            .eq("livre_id", livreId)
            .order("cree_le", { ascending: true });
        commentaires = error ? [] : data;
        dessinerCommentaires();
    }

    function dessinerCommentaires() {
        const profil = C.profil;
        zNb.textContent = commentaires.length ? `${commentaires.length}` : "";

        zListe.innerHTML = commentaires.length
            ? commentaires.map(c => {
                const pseudo = c.profils?.pseudo || "membre";
                const peutSupprimer = profil && (profil.id === c.auteur || profil.est_admin);
                return `
                    <li class="commentaire">
                        <div class="commentaire-entete">
                            <span class="avatar" aria-hidden="true">${e(pseudo[0].toUpperCase())}</span>
                            <strong>${e(pseudo)}</strong>
                            <time datetime="${e(c.cree_le)}">${e(C.formatDate(c.cree_le))}</time>
                            ${peutSupprimer ? `<button type="button" class="lien lien-danger" data-supprimer-commentaire="${c.id}">Supprimer<span class="visuellement-cache"> le commentaire de ${e(pseudo)}</span></button>` : ""}
                        </div>
                        <p class="commentaire-texte">${e(c.texte)}</p>
                    </li>`;
            }).join("")
            : `<li class="aucun-commentaire">Aucun commentaire pour l'instant. Sois le premier ou la première !</li>`;

        zFormulaire.innerHTML = profil
            ? `
                <form class="formulaire-commentaire" novalidate>
                    <label for="nouveau-commentaire">Ton commentaire</label>
                    <textarea id="nouveau-commentaire" name="texte" rows="3" maxlength="2000" required
                              placeholder="Qu'en as-tu pensé ? Évite de dévoiler la fin…"></textarea>
                    <div class="formulaire-pied">
                        <span class="aide" data-compteur-caracteres>0 / 2000</span>
                        <button type="submit" class="bouton">Publier</button>
                    </div>
                    <p class="message-formulaire" role="status" aria-live="polite"></p>
                </form>`
            : `
                <p class="invitation">
                    <button type="button" class="bouton-contour" data-connexion>Se connecter pour commenter</button>
                </p>`;
    }

    zone.addEventListener("input", event => {
        if (event.target.id !== "nouveau-commentaire") return;
        zone.querySelector("[data-compteur-caracteres]").textContent = `${event.target.value.length} / 2000`;
    });

    zone.addEventListener("submit", async event => {
        if (!event.target.matches(".formulaire-commentaire")) return;
        event.preventDefault();
        const f = event.target;
        const texte = f.texte.value.trim();
        const message = f.querySelector(".message-formulaire");
        if (!texte) {
            message.textContent = "Écris quelque chose avant de publier.";
            f.texte.focus();
            return;
        }
        f.querySelector("button").disabled = true;
        const { error } = await C.client.from("commentaires").insert({ livre_id: livreId, texte });
        f.querySelector("button").disabled = false;
        if (error) {
            message.textContent = C.traduireErreur(error);
            return;
        }
        await chargerCommentaires();
        zone.querySelector("#nouveau-commentaire")?.focus();
    });

    // ---------------- Clics : connexion, suppression, retrait ----------------

    zone.addEventListener("click", async event => {
        if (event.target.closest("[data-connexion]")) C.ouvrirCompte("connexion");

        const boutonSuppr = event.target.closest("[data-supprimer-commentaire]");
        if (boutonSuppr && confirm("Supprimer ce commentaire ? Cette action est définitive.")) {
            const { error } = await C.client.from("commentaires").delete().eq("id", boutonSuppr.dataset.supprimerCommentaire);
            if (error) alert(C.traduireErreur(error));
            chargerCommentaires();
        }

    });

    // Redessiner quand on se connecte / se déconnecte
    C.surChangement(() => {
        if (!C.pret) return;
        chargerSuivi();
        chargerFormats();
        chargerCommentaires();
    });
}
