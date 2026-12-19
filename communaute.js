/*
  👥 Espace communautaire : comptes, commentaires, formats de lecture, idées et PAL.

  Ce fichier gère :
    - la connexion à Supabase (avec les valeurs de config.js)
    - la fenêtre « Mon compte » (inscription, connexion, mot de passe oublié, pseudo)
    - des petites fonctions utilisées par livre.html et idees.html

  Il a besoin de : config.js et de la bibliothèque Supabase (chargée depuis jsdelivr).
*/

const Communaute = (() => {

    // ------------------------------------------------------------------
    //  Outils
    // ------------------------------------------------------------------

    // Indispensable : tout texte écrit par un membre passe par ici avant d'être affiché
    const echapper = texte => String(texte ?? "").replace(/[&<>"']/g, c => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[c]));

    const formatDate = iso => {
        const d = new Date(iso);
        const secondes = (Date.now() - d.getTime()) / 1000;
        if (secondes < 60) return "à l'instant";
        if (secondes < 3600) return `il y a ${Math.floor(secondes / 60)} min`;
        if (secondes < 86400) return `il y a ${Math.floor(secondes / 3600)} h`;
        if (secondes < 7 * 86400) return `il y a ${Math.floor(secondes / 86400)} j`;
        return d.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
    };

    // Messages d'erreur de Supabase traduits en français clair
    const traduireErreur = erreur => {
        const m = (erreur && (erreur.message || String(erreur))) || "";
        if (/invalid login credentials/i.test(m)) return "E-mail ou mot de passe incorrect.";
        if (/email not confirmed/i.test(m)) return "Ton adresse e-mail n'est pas encore confirmée : clique sur le lien reçu par e-mail.";
        if (/already registered|already been registered/i.test(m)) return "Un compte existe déjà avec cette adresse e-mail.";
        if (/password.*(at least|characters)/i.test(m)) return "Le mot de passe doit contenir au moins 6 caractères.";
        if (/rate limit|too many/i.test(m)) return "Trop d'essais d'affilée : patiente quelques minutes avant de réessayer.";
        if (/unable to validate email|invalid email/i.test(m)) return "Cette adresse e-mail ne semble pas valide.";
        if (/suivi_membre_livre_id_key/i.test(m)) return "Ce livre est déjà dans ta librairie.";
        if (/does not exist|could not find the (table|function)|schema cache/i.test(m)) return "La base n'est pas encore à jour : exécute le fichier supabase/mise-a-jour-suivi.sql dans Supabase (SQL Editor).";
        if (/profils_pseudo_unique|duplicate key/i.test(m)) return "Ce pseudo est déjà pris, choisis-en un autre.";
        if (/check constraint/i.test(m)) return "Le texte est vide ou trop long.";
        if (/failed to fetch|network/i.test(m)) return "Impossible de joindre le serveur. Vérifie ta connexion Internet.";
        return "Une erreur est survenue. Réessaie dans un instant.";
    };

    // ------------------------------------------------------------------
    //  Connexion à Supabase
    // ------------------------------------------------------------------

    const configure = typeof SUPABASE_URL === "string" && SUPABASE_URL.startsWith("https://")
                   && typeof SUPABASE_CLE === "string" && SUPABASE_CLE.length > 20;
    const bibliothequeChargee = typeof window.supabase !== "undefined" && typeof window.supabase.createClient === "function";

    // "actif" = on peut utiliser les comptes et commentaires
    const actif = configure && bibliothequeChargee;
    const raisonInactif = !configure
        ? "L'espace communautaire n'est pas encore configuré (voir config.js)."
        : "L'espace communautaire n'est pas disponible hors connexion.";

    const client = actif ? window.supabase.createClient(SUPABASE_URL, SUPABASE_CLE) : null;

    let session = null;
    let profil = null;          // { id, pseudo, est_admin }
    let pret = false;           // devient vrai quand on sait si quelqu'un est connecté
    const ecouteurs = [];

    const surChangement = fonction => {
        ecouteurs.push(fonction);
        fonction({ session, profil });
    };
    const prevenir = () => ecouteurs.forEach(f => f({ session, profil }));

    async function chargerProfil() {
        if (!session) { profil = null; return; }
        const { data } = await client.from("profils").select("id, pseudo, est_admin").eq("id", session.user.id).maybeSingle();
        profil = data || { id: session.user.id, pseudo: "membre", est_admin: false };
    }

    // ------------------------------------------------------------------
    //  Fenêtre « Mon compte »
    // ------------------------------------------------------------------

    const ADRESSE_RETOUR = () => new URL("index.html", location.href).href;

    function creerFenetre() {
        const fenetre = document.createElement("dialog");
        fenetre.id = "fenetre-compte";
        fenetre.className = "fenetre";
        fenetre.setAttribute("aria-labelledby", "fenetre-titre");
        fenetre.innerHTML = `
            <div class="fenetre-entete">
                <h2 id="fenetre-titre">Mon compte</h2>
                <button type="button" class="bouton-fermer" data-fermer aria-label="Fermer">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>
                </button>
            </div>
            <p class="fenetre-message" role="status" aria-live="polite"></p>

            <!-- Connexion -->
            <form class="vue" data-vue="connexion" novalidate>
                <div class="champ-simple">
                    <label for="cx-email">Adresse e-mail</label>
                    <input id="cx-email" name="email" type="email" autocomplete="email" required>
                </div>
                <div class="champ-simple">
                    <label for="cx-mdp">Mot de passe</label>
                    <input id="cx-mdp" name="mdp" type="password" autocomplete="current-password" required>
                </div>
                <button type="submit" class="bouton bouton-large">Se connecter</button>
                <p class="fenetre-liens">
                    <button type="button" class="lien" data-aller="oubli">Mot de passe oublié ?</button>
                    <span aria-hidden="true">·</span>
                    <button type="button" class="lien" data-aller="inscription">Créer un compte</button>
                </p>
            </form>

            <!-- Inscription -->
            <form class="vue" data-vue="inscription" novalidate hidden>
                <div class="champ-simple">
                    <label for="ins-pseudo">Pseudo <span class="aide">(visible par les autres membres)</span></label>
                    <input id="ins-pseudo" name="pseudo" type="text" autocomplete="nickname" minlength="2" maxlength="30" required>
                </div>
                <div class="champ-simple">
                    <label for="ins-email">Adresse e-mail <span class="aide">(jamais affichée)</span></label>
                    <input id="ins-email" name="email" type="email" autocomplete="email" required>
                </div>
                <div class="champ-simple">
                    <label for="ins-mdp">Mot de passe <span class="aide">(6 caractères minimum)</span></label>
                    <input id="ins-mdp" name="mdp" type="password" autocomplete="new-password" minlength="6" required>
                </div>
                <button type="submit" class="bouton bouton-large">Créer mon compte</button>
                <p class="fenetre-liens">
                    Déjà inscrit·e ? <button type="button" class="lien" data-aller="connexion">Se connecter</button>
                </p>
            </form>

            <!-- Mot de passe oublié -->
            <form class="vue" data-vue="oubli" novalidate hidden>
                <p>Indique ton adresse e-mail : tu recevras un lien pour choisir un nouveau mot de passe.</p>
                <div class="champ-simple">
                    <label for="ou-email">Adresse e-mail</label>
                    <input id="ou-email" name="email" type="email" autocomplete="email" required>
                </div>
                <button type="submit" class="bouton bouton-large">Envoyer le lien</button>
                <p class="fenetre-liens">
                    <button type="button" class="lien" data-aller="connexion">← Retour à la connexion</button>
                </p>
            </form>

            <!-- Nouveau mot de passe (après le lien reçu par e-mail) -->
            <form class="vue" data-vue="nouveau-mdp" novalidate hidden>
                <div class="champ-simple">
                    <label for="nv-mdp">Nouveau mot de passe <span class="aide">(6 caractères minimum)</span></label>
                    <input id="nv-mdp" name="mdp" type="password" autocomplete="new-password" minlength="6" required>
                </div>
                <button type="submit" class="bouton bouton-large">Enregistrer</button>
            </form>

            <!-- Profil (connecté) -->
            <form class="vue" data-vue="profil" novalidate hidden>
                <p class="fenetre-bonjour">Connecté·e en tant que <strong data-pseudo></strong><span data-admin hidden> · administratrice</span></p>
                <div class="champ-simple">
                    <label for="pr-pseudo">Changer de pseudo</label>
                    <input id="pr-pseudo" name="pseudo" type="text" minlength="2" maxlength="30" required>
                </div>
                <button type="submit" class="bouton-contour bouton-large">Enregistrer le pseudo</button>
                <button type="button" class="bouton bouton-large" data-deconnexion>Se déconnecter</button>
            </form>
        `;
        document.body.appendChild(fenetre);

        const message = fenetre.querySelector(".fenetre-message");
        const titre = fenetre.querySelector("#fenetre-titre");
        const titres = { connexion: "Se connecter", inscription: "Créer un compte", oubli: "Mot de passe oublié", "nouveau-mdp": "Nouveau mot de passe", profil: "Mon compte" };

        const afficherMessage = (texte, type = "info") => {
            message.textContent = texte || "";
            message.dataset.type = type;
        };

        const montrerVue = nom => {
            fenetre.querySelectorAll(".vue").forEach(v => v.hidden = v.dataset.vue !== nom);
            titre.textContent = titres[nom];
            afficherMessage("");
            if (nom === "profil" && profil) {
                fenetre.querySelector("[data-pseudo]").textContent = profil.pseudo;
                fenetre.querySelector("[data-admin]").hidden = !profil.est_admin;
                fenetre.querySelector("#pr-pseudo").value = profil.pseudo;
            }
            const premierChamp = fenetre.querySelector(`.vue[data-vue="${nom}"] input`);
            if (premierChamp && fenetre.open) premierChamp.focus();
        };

        const occupe = (formulaire, oui) => {
            formulaire.querySelectorAll("button, input").forEach(el => el.disabled = oui);
            formulaire.setAttribute("aria-busy", oui ? "true" : "false");
        };

        // Liens entre les vues
        fenetre.addEventListener("click", event => {
            const aller = event.target.closest("[data-aller]");
            if (aller) montrerVue(aller.dataset.aller);
            if (event.target.closest("[data-fermer]")) fenetre.close();
            if (event.target === fenetre) fenetre.close();   // clic à côté de la fenêtre
        });

        // Envoi des formulaires
        fenetre.addEventListener("submit", async event => {
            event.preventDefault();
            const f = event.target;
            const v = f.dataset.vue;
            const donnees = Object.fromEntries(new FormData(f));
            if (!f.checkValidity()) {
                afficherMessage("Vérifie les champs : un champ est vide ou incomplet.", "erreur");
                f.querySelector(":invalid")?.focus();
                return;
            }
            occupe(f, true);
            try {
                if (v === "connexion") {
                    const { error } = await client.auth.signInWithPassword({ email: donnees.email.trim(), password: donnees.mdp });
                    if (error) throw error;
                    fenetre.close();
                }
                if (v === "inscription") {
                    const { data, error } = await client.auth.signUp({
                        email: donnees.email.trim(),
                        password: donnees.mdp,
                        options: { data: { pseudo: donnees.pseudo.trim() }, emailRedirectTo: ADRESSE_RETOUR() }
                    });
                    if (error) throw error;
                    if (data.session) {
                        fenetre.close();
                    } else {
                        montrerVue("connexion");
                        afficherMessage("Compte créé ! Clique sur le lien reçu par e-mail pour le confirmer, puis connecte-toi.", "succes");
                    }
                }
                if (v === "oubli") {
                    const { error } = await client.auth.resetPasswordForEmail(donnees.email.trim(), { redirectTo: ADRESSE_RETOUR() });
                    if (error) throw error;
                    afficherMessage("Si un compte existe avec cette adresse, un e-mail vient d'être envoyé.", "succes");
                }
                if (v === "nouveau-mdp") {
                    const { error } = await client.auth.updateUser({ password: donnees.mdp });
                    if (error) throw error;
                    montrerVue("profil");
                    afficherMessage("Mot de passe modifié.", "succes");
                }
                if (v === "profil") {
                    const pseudo = donnees.pseudo.trim();
                    const { error } = await client.from("profils").update({ pseudo }).eq("id", session.user.id);
                    if (error) throw error;
                    await chargerProfil();
                    prevenir();
                    montrerVue("profil");
                    afficherMessage("Pseudo enregistré.", "succes");
                }
            } catch (erreur) {
                afficherMessage(traduireErreur(erreur), "erreur");
            } finally {
                occupe(f, false);
            }
        });

        fenetre.querySelector("[data-deconnexion]").addEventListener("click", async () => {
            await client.auth.signOut();
            fenetre.close();
        });

        return {
            ouvrir(vue) {
                montrerVue(vue || (session ? "profil" : "connexion"));
                if (!fenetre.open) fenetre.showModal();
                fenetre.querySelector(`.vue:not([hidden]) input`)?.focus();
            }
        };
    }

    let fenetreCompte = null;
    const ouvrirCompte = vue => {
        if (!actif) return;
        fenetreCompte ??= creerFenetre();
        fenetreCompte.ouvrir(vue);
    };

    // ------------------------------------------------------------------
    //  Bouton « Compte » de la barre de navigation
    // ------------------------------------------------------------------

    function brancherBoutonCompte() {
        const bouton = document.getElementById("bouton-compte");
        if (!bouton) return;
        bouton.hidden = !actif;
        if (!actif) return;
        const libelle = bouton.querySelector("[data-libelle]");
        bouton.addEventListener("click", () => ouvrirCompte());
        surChangement(({ profil }) => {
            libelle.textContent = profil ? profil.pseudo : "Connexion";
            bouton.setAttribute("aria-label", profil ? `Mon compte (${profil.pseudo})` : "Se connecter ou créer un compte");
            bouton.classList.toggle("est-connecte", !!profil);
        });
    }

    // ------------------------------------------------------------------
    //  Démarrage
    // ------------------------------------------------------------------

    if (actif) {
        client.auth.onAuthStateChange((evenement, nouvelleSession) => {
            session = nouvelleSession;
            // Laisser Supabase finir avant d'interroger la base (recommandé par Supabase)
            setTimeout(async () => {
                await chargerProfil();
                pret = true;
                prevenir();
                if (evenement === "PASSWORD_RECOVERY") ouvrirCompte("nouveau-mdp");
            }, 0);
        });
    }

    document.addEventListener("DOMContentLoaded", brancherBoutonCompte);

    return {
        configure, actif, raisonInactif, client,
        echapper, formatDate, traduireErreur,
        surChangement, ouvrirCompte,
        get session() { return session; },
        get profil() { return profil; },
        get pret() { return pret; }
    };
})();
