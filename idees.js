/*
  💡 « Idées des membres » (onglet Recommandations)
    Chaque membre propose un livre à Laury, les autres peuvent le soutenir
    et l'ajouter en un clic à leur propre PAL.
*/

document.addEventListener("DOMContentLoaded", () => {
    const C = Communaute;
    const e = C.echapper;
    const CATEGORIES = ["Roman", "Manga", "BD", "Autre"];
    const page = document.getElementById("contenu");

    const normaliser = t => (t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    const catalogue = typeof livres !== "undefined" ? livres : [];
    const titresDuCarnet = new Map(catalogue.map(l => [normaliser(l.titre), l.id]));

    // ---------------- Pas de base : message et arrêt ----------------
    if (!C.actif) {
        const msg = document.getElementById("message-inactif");
        msg.textContent = C.raisonInactif;
        msg.hidden = false;
        document.getElementById("panneau-idees").hidden = true;
        return;
    }

    const zForm = document.getElementById("zone-form-idee");
    const zIdees = document.getElementById("liste-idees");
    const filtreCat = document.getElementById("filtre-categorie-idees");
    const tri = document.getElementById("tri-idees");

    let idees = [];
    let votes = [];

    // ---------------- Formulaire ----------------
    function dessinerFormulaire() {
        zForm.innerHTML = C.profil ? `
            <form data-idee novalidate>
                <h2>Proposer un livre à Laury</h2>
                <div class="champ-simple">
                    <label for="idee-titre">Titre <span class="aide">(obligatoire)</span></label>
                    <input id="idee-titre" name="titre" maxlength="200" required>
                </div>
                <div class="champ-simple">
                    <label for="idee-auteur">Auteur ou autrice</label>
                    <input id="idee-auteur" name="auteur_livre" maxlength="120">
                </div>
                <div class="champ-simple">
                    <label for="idee-categorie">Catégorie</label>
                    <select id="idee-categorie" name="categorie">${CATEGORIES.map(c => `<option>${c}</option>`).join("")}</select>
                </div>
                <div class="champ-simple">
                    <label for="idee-message">Pourquoi tu le conseilles ?</label>
                    <textarea id="idee-message" name="message" rows="3" maxlength="1000"></textarea>
                </div>
                <button type="submit" class="bouton bouton-large">Proposer</button>
                <p class="message-formulaire" role="status" aria-live="polite"></p>
            </form>` : `
            <h2>Proposer un livre à Laury</h2>
            <p>Il faut un compte (gratuit) pour participer.</p>
            <button type="button" class="bouton bouton-large" data-connexion>Se connecter / créer un compte</button>`;
    }

    page.addEventListener("submit", async event => {
        const f = event.target.closest("form[data-idee]");
        if (!f) return;
        event.preventDefault();
        const message = f.querySelector(".message-formulaire");
        const d = Object.fromEntries(new FormData(f));
        if (!d.titre.trim()) {
            message.textContent = "Indique au moins le titre.";
            f.titre.focus();
            return;
        }
        const bouton = f.querySelector('button[type="submit"]');
        bouton.disabled = true;
        const { error } = await C.client.from("idees").insert({
            sorte: "idee",
            titre: d.titre.trim(),
            auteur_livre: d.auteur_livre.trim() || null,
            categorie: d.categorie,
            message: d.message.trim() || null
        });
        bouton.disabled = false;
        if (error) { message.textContent = C.traduireErreur(error); return; }
        f.reset();
        message.textContent = "Merci, ton idée est publiée !";
        await charger();
        f.titre.focus();
    });

    // ---------------- Chargement ----------------
    async function charger() {
        const [r1, r2] = await Promise.all([
            C.client.from("idees").select("id, sorte, titre, auteur_livre, categorie, message, membre, cree_le, profils(pseudo)")
                .eq("sorte", "idee").order("cree_le", { ascending: false }),
            C.client.from("votes").select("idee_id, membre")
        ]);
        if (C.profil) { try { await Suivi.charger(true); } catch { /* la PAL n'est pas indispensable ici */ } }
        idees = r1.error ? [] : r1.data;
        votes = r2.error ? [] : r2.data;
        if (r1.error) zIdees.innerHTML = `<li class="note-discrete">${e(C.traduireErreur(r1.error))}</li>`;
        else dessinerIdees();
    }

    /* Ce livre est-il déjà dans MA librairie ? */
    function dansMaLibrairie(idee) {
        const etat = C.profil && Suivi.etat;
        if (!etat) return false;
        const t = normaliser(idee.titre);
        return etat.livres.some(l => normaliser(l.titre) === t);
    }

    function dessinerIdees() {
        const profil = C.profil;
        let liste = [...idees];
        if (filtreCat.value) liste = liste.filter(i => i.categorie === filtreCat.value);
        const nbVotes = id => votes.filter(v => v.idee_id === id).length;
        const jaiVote = id => profil && votes.some(v => v.idee_id === id && v.membre === profil.id);
        if (tri.value === "votes") liste.sort((a, b) => nbVotes(b.id) - nbVotes(a.id) || b.cree_le.localeCompare(a.cree_le));

        if (!liste.length) {
            zIdees.innerHTML = `<li class="vide-idees">Aucune idée pour l'instant${filtreCat.value ? " dans cette catégorie" : ""}. Lance-toi !</li>`;
            return;
        }

        zIdees.innerHTML = liste.map(i => {
            const pseudo = i.profils?.pseudo || "membre";
            const peutSupprimer = profil && (profil.id === i.membre || profil.est_admin);
            const n = nbVotes(i.id);
            const vote = jaiVote(i.id);
            const idCarnet = titresDuCarnet.get(normaliser(i.titre));
            const dejaChezMoi = dansMaLibrairie(i);
            return `
                <li class="carte-idee">
                    <div class="carte-idee-haut">
                        <span class="tag-type">${e(i.categorie)}</span>
                        ${idCarnet ? `<a class="tag-carnet" href="livre.html?id=${encodeURIComponent(idCarnet)}">Déjà dans le carnet</a>` : ""}
                    </div>
                    <h3>${e(i.titre)}</h3>
                    ${i.auteur_livre ? `<p class="carte-idee-auteur">${e(i.auteur_livre)}</p>` : ""}
                    ${i.message ? `<p class="carte-idee-message">${e(i.message)}</p>` : ""}
                    <p class="carte-idee-par">Proposé par <strong>${e(pseudo)}</strong> · ${e(C.formatDate(i.cree_le))}</p>
                    <div class="carte-idee-pied">
                        ${dejaChezMoi
                            ? `<span class="carte-idee-ok">${UI.svg('<path d="M5 12l4 4 10-10"/>')} Dans ma librairie</span>`
                            : `<button type="button" class="bouton-pal" data-pal-idee="${i.id}" aria-label="Ajouter « ${e(i.titre)} » à ma PAL">
                                   ${UI.svg('<path d="M12 5v14"/><path d="M5 12h14"/>')} Ma PAL</button>`}
                        <span class="carte-idee-actions">
                            ${peutSupprimer ? `<button type="button" class="lien lien-danger" data-supprimer-idee="${i.id}">Supprimer<span class="visuellement-cache"> l'idée « ${e(i.titre)} »</span></button>` : ""}
                            <button type="button" class="bouton-vote" data-voter="${i.id}" aria-pressed="${vote ? "true" : "false"}"
                                    aria-label="Moi aussi, je soutiens « ${e(i.titre)} » (${n} soutien${n > 1 ? "s" : ""})">
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="${vote ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-7-4.4-9.5-8.6C.8 9.3 2.6 5 6.6 5c2.2 0 3.6 1.3 5.4 3.2C13.8 6.3 15.2 5 17.4 5c4 0 5.8 4.3 4.1 7.4C19 16.6 12 21 12 21z"/></svg>
                                <span aria-hidden="true">${n}</span>
                            </button>
                        </span>
                    </div>
                </li>`;
        }).join("");
    }

    filtreCat.addEventListener("change", dessinerIdees);
    tri.addEventListener("change", dessinerIdees);

    // ---------------- Clics ----------------
    page.addEventListener("click", async event => {
        if (event.target.closest("[data-connexion]")) { C.ouvrirCompte("connexion"); return; }

        const boutonPal = event.target.closest("[data-pal-idee]");
        if (boutonPal) {
            if (!C.profil) { C.ouvrirCompte("connexion"); return; }
            const i = idees.find(x => String(x.id) === boutonPal.dataset.palIdee);
            const idCarnet = titresDuCarnet.get(normaliser(i.titre));
            boutonPal.disabled = true;
            try {
                if (idCarnet) await Suivi.ajouterDuCatalogue(idCarnet, "a_lire");
                else await Suivi.enregistrer(null, { titre: i.titre, auteur: i.auteur_livre, categorie: i.categorie, statut: "a_lire" });
                dessinerIdees();
            } catch (erreur) {
                boutonPal.disabled = false;
                alert(C.traduireErreur(erreur));
            }
            return;
        }

        const boutonVote = event.target.closest("[data-voter]");
        if (boutonVote) {
            if (!C.profil) { C.ouvrirCompte("connexion"); return; }
            const id = Number(boutonVote.dataset.voter);
            const dejaVote = boutonVote.getAttribute("aria-pressed") === "true";
            boutonVote.disabled = true;
            const { error } = dejaVote
                ? await C.client.from("votes").delete().eq("idee_id", id).eq("membre", C.profil.id)
                : await C.client.from("votes").insert({ idee_id: id });
            if (error) alert(C.traduireErreur(error));
            await charger();
            document.querySelector(`[data-voter="${id}"]`)?.focus();
            return;
        }

        const boutonSuppr = event.target.closest("[data-supprimer-idee]");
        if (boutonSuppr && confirm("Supprimer définitivement cette idée ?")) {
            const { error } = await C.client.from("idees").delete().eq("id", boutonSuppr.dataset.supprimerIdee);
            if (error) alert(C.traduireErreur(error));
            charger();
        }
    });

    C.surChangement(() => {
        if (!C.pret) return;
        dessinerFormulaire();
        charger();
    });
});
