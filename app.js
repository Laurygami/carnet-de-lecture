/*
  📲 Mode application : active le fonctionnement hors connexion
  et affiche un bouton « Installer » quand le téléphone le permet.
*/

// 1. Service worker (ne fonctionne qu'en https ou sur localhost, pas en ouvrant le fichier directement)
if ("serviceWorker" in navigator && location.protocol !== "file:") {
    window.addEventListener("load", () => {
        navigator.serviceWorker.register("service-worker.js").catch(() => {
            /* pas grave : le site marche quand même, simplement sans le mode hors connexion */
        });
    });
}

// 2. Bouton « Installer l'app » (Android, Chrome, Edge sur ordinateur)
let demandeInstallation = null;

window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();                 // on remplace la bannière automatique par notre bouton
    demandeInstallation = event;
    const bouton = document.getElementById("bouton-installer");
    if (bouton) bouton.hidden = false;
});

window.addEventListener("appinstalled", () => {
    demandeInstallation = null;
    const bouton = document.getElementById("bouton-installer");
    if (bouton) bouton.hidden = true;
});

document.addEventListener("DOMContentLoaded", () => {
    const bouton = document.getElementById("bouton-installer");
    if (!bouton) return;

    bouton.addEventListener("click", async () => {
        if (!demandeInstallation) return;
        demandeInstallation.prompt();
        await demandeInstallation.userChoice;
        demandeInstallation = null;
        bouton.hidden = true;
    });
});
