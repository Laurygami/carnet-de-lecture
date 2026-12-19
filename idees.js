/*
  💡 Page « Idées & PAL »
    - Idées de livres : chaque membre propose un livre à Laury, les autres peuvent le soutenir
    - Piles à lire (PAL) : chaque membre partage la liste des livres qu'il compte lire
*/

document.addEventListener("DOMContentLoaded", () => {
    const C = Communaute;
    const e = C.echapper;
    const CATEGORIES = ["Roman", "Manga", "BD", "Autre"];

    const normaliser = t => (t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    const titresDuCarnet = new Set((typeof livres !== "undefined" ? livres : []).map(l => normaliser(l.titre)));
    const dejaDansCarnet = titre => titresDuCarnet.has(normaliser(titre));

    // ---------------- Onglets (clavier : flèches gauche/droite) ----------------
    const onglets = [...document.querySelectorAll('[role="tab"]')];
    const activer = onglet => {
        onglets.forEach(o => {
            const actif = o === onglet;
            o.setAttribute("aria-selected", actif);
            o.tabIndex = actif ? 0 : -1;
            document.getElementById(o.getAttribute("aria-controls")).hidden = !actif;
        });
        history.replaceState(null, "", onglet.id === "tab-pal" ? "#pal" : "#idees");
    };
    onglets.forEach((o, i) => {
        o.addEventListener("click", () => activer(o));
        o.addEventListener("keydown", ev => {
            if (ev.key !== "ArrowRight" && ev.key !== "ArrowLeft") return;
            const suivant = onglets[(i + (ev.key === "ArrowRight" ? 1 : onglets.length - 1)) % onglets.length];
            activer(suivant);
            suivant.focus();
        });
    });
    if (location.hash === "#pal") activer(document.getElementById("tab-pal"));

    // ---------------- Pas de base : message et arrêt ----------------
    if (!C.actif) {
        const msg = document.getElementById("message-inactif");
        msg.textContent = C.raisonInactif;
        msg.hidden = false;
        document.querySelectorAll('[role="tabpanel"]').forEach(p => p.hidden = true);
        document.querySelector(".onglets-page").hidden = true;
        return;
    }

    const zFormIdee = document.getElementById("zone-form-idee");
    const zFormPal = document.getElementById("zone-form-pal");
    const zIdees = document.getElementById("liste-idees");
    const zPal = document.getElementById("liste-pal");
    const filtreCat = document.getElementById("filtre-categorie-idees");
    const tri = document.getElementById("tri-idees");

    let idees = [];     // idées + PAL (champ "sorte")
    let votes = [];

    const optionsCategories = choix => CATEGORIES.map(c => `<option ${c === choix ? "selected" : ""}>${c}</option>`).join("");

    // ---------------- Formulaires ----------------
    function dessinerFormulaires() {
        const profil = C.profil;
        const invitation = texte => `
            <h2>${texte}</h2>
            <p>Il faut un compte (gratuit) pour participer.</p>
            <button type="button" class="bouton bouton-large" data-connexion>Se connecter / créer un compte</button>`;

        zFormIdee.innerHTML = profil ? `
            <form data-sorte="idee" novalidate>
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
                    <select id="idee-categorie" name="categorie">${optionsCategories("Roman")}</select>
                </div>
                <div class="champ-simple">
                    <label for="idee-message">Pourquoi tu le conseilles ?</label>
                    <textarea id="idee-message" name="message" rows="3" maxlength="1000"></textarea>
                </div>
                <button type="submit" class="bouton bouton-large">Proposer</button>
                <p class="message-formulaire" role="status" aria-live="polite"></p>
            </form>` : invitation("Proposer un livre à Laury");

        zFormPal.innerHTML = profil ? `
            <form data-sorte="pal" novalidate>
                <h2>Ajouter à ma pile à lire</h2>
                <div class="champ-simple">
                    <label for="pal-titre">Titre <span class="aide">(obligatoire)</span></label>
                    <input id="pal-titre" name="titre" maxlength="200" required>
                </div>
                <div class="champ-simple">
                    <label for="pal-auteur">Auteur ou autrice</label>
                    <input id="pal-auteur" name="auteur_livre" maxlength="120">
                </div>
                <div class="champ-simple">
                    <label for="pal-categorie">Catégorie</label>
                    <select id="pal-categorie" name="categorie">${optionsCategories("Roman")}</select>
                </div>
                <button type="submit" class="bouton bouton-large">Ajouter</button>
                <p class="message-formulaire" role="status" aria-live="polite"></p>
            </form>` : invitation("Partager ta pile à lire");
    }

    document.addEventListener("submit", async event => {
        const f = event.target.closest("form[data-sorte]");
        if (!f) return;
        event.preventDefault();
        const message = f.querySelector(".message-formulaire");
        const d = Object.fromEntries(new FormData(f));
        if (!d.titre.trim()) {
            message.textContent = "Indique au moins le titre.";
            f.titre.focus();
            return;
        }
        const nouvelle = {
            sorte: f.dataset.sorte,
            titre: d.titre.trim(),
            auteur_livre: d.auteur_livre?.trim() || null,
            categorie: d.categorie,
            message: d.message?.trim() || null
        };
        f.querySelector('button[type="submit"]').disabled = true;
        const { error } = await C.client.from("idees").insert(nouvelle);
        f.querySelector('button[type="submit"]').disabled = false;
        if (error) {
            message.textContent = C.traduireErreur(error);
            return;
        }
        f.reset();
        message.textContent = f.dataset.sorte === "idee" ? "Merci, ton idée est publiée !" : "Ajouté à ta pile à lire.";
        await charger();
        f.titre.focus();
    });

    // ---------------- Chargement ----------------
    async function charger() {
        const [r1, r2] = await Promise.all([
            C.client.from("idees").select("id, sorte, titre, auteur_livre, categorie, message, membre, cree_le, profils(pseudo)").order("cree_le", { ascending: false }),
            C.client.from("votes").select("idee_id, membre")
        ]);
        idees = r1.error ? [] : r1.data;
        votes = r2.error ? [] : r2.data;
        if (r1.error) zIdees.innerHTML = `<li class="note-discrete">${e(C.traduireErreur(r1.error))}</li>`;
        else { dessinerIdees(); dessinerPal(); }
    }

    // ---------------- Idées ----------------
    function dessinerIdees() {
        const profil = C.profil;
        let liste = idees.filter(i => i.sorte === "idee");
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
            return `
                <li class="carte-idee">
                    <div class="carte-idee-haut">
                        <span class="tag-type">${e(i.categorie)}</span>
                        ${dejaDansCarnet(i.titre) ? `<span class="tag-carnet">Déjà dans le carnet</span>` : ""}
                    </div>
                    <h3>${e(i.titre)}</h3>
                    ${i.auteur_livre ? `<p class="carte-idee-auteur">${e(i.auteur_livre)}</p>` : ""}
                    ${i.message ? `<p class="carte-idee-message">${e(i.message)}</p>` : ""}
                    <div class="carte-idee-pied">
                        <span class="carte-idee-par">Proposé par <strong>${e(pseudo)}</strong> · ${e(C.formatDate(i.cree_le))}</span>
                        <span class="carte-idee-actions">
                            ${peutSupprimer ? `<button type="button" class="lien lien-danger" data-supprimer="${i.id}">Supprimer<span class="visuellement-cache"> l'idée « ${e(i.titre)} »</span></button>` : ""}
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

    // ---------------- PAL ----------------
    function dessinerPal() {
        const profil = C.profil;
        const pal = idees.filter(i => i.sorte === "pal");
        if (!pal.length) {
            zPal.innerHTML = `<p class="vide-idees">Personne n'a encore partagé sa pile à lire.</p>`;
            return;
        }
        // Regrouper par membre (la mienne en premier)
        const parMembre = {};
        pal.forEach(i => (parMembre[i.membre] ??= { pseudo: i.profils?.pseudo || "membre", livres: [] }).livres.push(i));
        const ordre = Object.keys(parMembre).sort((a, b) =>
            (b === profil?.id) - (a === profil?.id) || parMembre[a].pseudo.localeCompare(parMembre[b].pseudo, "fr"));

        zPal.innerHTML = ordre.map(id => {
            const m = parMembre[id];
            const estMoi = profil?.id === id;
            return `
                <section class="carte-pal" aria-label="Pile à lire de ${e(m.pseudo)}">
                    <h2><span class="avatar" aria-hidden="true">${e(m.pseudo[0].toUpperCase())}</span>
                        ${estMoi ? "Ma pile à lire" : `PAL de ${e(m.pseudo)}`}
                        <span class="compteur">${m.livres.length} livre${m.livres.length > 1 ? "s" : ""}</span></h2>
                    <ul>
                        ${m.livres.map(i => `
                            <li>
                                <span class="pal-titre">${e(i.titre)}</span>
                                ${i.auteur_livre ? `<span class="pal-auteur">${e(i.auteur_livre)}</span>` : ""}
                                <span class="tag-type">${e(i.categorie)}</span>
                                ${(estMoi || profil?.est_admin) ? `<button type="button" class="lien lien-danger" data-supprimer="${i.id}">Retirer<span class="visuellement-cache"> « ${e(i.titre)} »</span></button>` : ""}
                            </li>`).join("")}
                    </ul>
                </section>`;
        }).join("");
    }

    // ---------------- Clics : connexion, vote, suppression ----------------
    document.addEventListener("click", async event => {
        if (event.target.closest("[data-connexion]")) C.ouvrirCompte("connexion");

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
        }

        const boutonSuppr = event.target.closest("[data-supprimer]");
        if (boutonSuppr && confirm("Supprimer définitivement ?")) {
            const { error } = await C.client.from("idees").delete().eq("id", boutonSuppr.dataset.supprimer);
            if (error) alert(C.traduireErreur(error));
            charger();
        }
    });

    C.surChangement(() => {
        dessinerFormulaires();
        charger();
    });
});
