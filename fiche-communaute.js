/*
  💬 Partie communautaire d'une fiche livre :
    - « Lu par les membres » : chaque membre indique le format dans lequel il a lu le livre
    - « Commentaires » : liste + formulaire

  Utilisé par livre.html : afficherCommunauteFiche(livreId, conteneur)
*/

const FORMATS = [
    { cle: "papier",  libelle: "Papier",       detail: "livre, manga ou BD imprimé" },
    { cle: "liseuse", libelle: "Liseuse",      detail: "Kindle, Kobo…" },
    { cle: "audio",   libelle: "Livre audio",  detail: "Audible, Storytel…" },
    { cle: "ecran",   libelle: "Écran",        detail: "téléphone, tablette, ordinateur" }
];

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
        <section class="fiche-bloc" aria-labelledby="t-lectures">
            <h2 id="t-lectures">Lu par les membres</h2>
            <ul class="compteurs-formats" data-compteurs></ul>
            <div data-mon-format></div>
        </section>

        <section class="fiche-bloc" aria-labelledby="t-commentaires">
            <h2 id="t-commentaires">Commentaires <span class="compteur" data-nb-commentaires></span></h2>
            <ol class="liste-commentaires" data-commentaires aria-live="polite"></ol>
            <div data-formulaire-commentaire></div>
        </section>
    `;

    const zCompteurs = zone.querySelector("[data-compteurs]");
    const zMonFormat = zone.querySelector("[data-mon-format]");
    const zListe = zone.querySelector("[data-commentaires]");
    const zNb = zone.querySelector("[data-nb-commentaires]");
    const zFormulaire = zone.querySelector("[data-formulaire-commentaire]");

    let lectures = [];
    let commentaires = [];

    // ---------------- Formats de lecture ----------------

    async function chargerLectures() {
        const { data, error } = await C.client.from("lectures").select("format, membre").eq("livre_id", livreId);
        lectures = error ? [] : data;
        dessinerLectures();
    }

    function dessinerLectures() {
        const total = lectures.length;
        zCompteurs.innerHTML = FORMATS.map(f => {
            const n = lectures.filter(l => l.format === f.cle).length;
            return `<li class="${n ? "" : "vide"}"><span>${f.libelle}</span> <strong>${n}</strong></li>`;
        }).join("") + (total ? "" : `<li class="aucun">Personne ne l'a encore indiqué.</li>`);

        const profil = C.profil;
        if (!profil) {
            zMonFormat.innerHTML = `
                <p class="invitation">
                    Tu as lu ce livre ?
                    <button type="button" class="lien" data-connexion>Connecte-toi</button> pour indiquer dans quel format.
                </p>`;
            return;
        }

        const monFormat = lectures.find(l => l.membre === profil.id)?.format || "";
        zMonFormat.innerHTML = `
            <fieldset class="choix-format">
                <legend>Et toi, tu l'as lu en :</legend>
                <div class="pastilles-choix">
                    ${FORMATS.map(f => `
                        <label class="pastille-choix" title="${e(f.detail)}">
                            <input type="radio" name="mon-format" value="${f.cle}" ${monFormat === f.cle ? "checked" : ""}>
                            <span>${f.libelle}</span>
                        </label>`).join("")}
                </div>
                ${monFormat ? `<button type="button" class="lien" data-retirer-format>Je ne l'ai pas lu (retirer)</button>` : ""}
            </fieldset>`;
    }

    zone.addEventListener("change", async event => {
        if (event.target.name !== "mon-format") return;
        const profil = C.profil;
        const { error } = await C.client.from("lectures")
            .upsert({ livre_id: livreId, membre: profil.id, format: event.target.value }, { onConflict: "livre_id,membre" });
        if (error) alert(C.traduireErreur(error));
        chargerLectures();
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
                            ${peutSupprimer ? `<button type="button" class="lien lien-danger" data-supprimer="${c.id}">Supprimer<span class="visuellement-cache"> le commentaire de ${e(pseudo)}</span></button>` : ""}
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

        const boutonSuppr = event.target.closest("[data-supprimer]");
        if (boutonSuppr && confirm("Supprimer ce commentaire ? Cette action est définitive.")) {
            const { error } = await C.client.from("commentaires").delete().eq("id", boutonSuppr.dataset.supprimer);
            if (error) alert(C.traduireErreur(error));
            chargerCommentaires();
        }

        if (event.target.closest("[data-retirer-format]")) {
            await C.client.from("lectures").delete().eq("livre_id", livreId).eq("membre", C.profil.id);
            chargerLectures();
        }
    });

    // Redessiner quand on se connecte / se déconnecte
    C.surChangement(() => {
        chargerLectures();
        chargerCommentaires();
    });
}
