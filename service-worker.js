/*
  📲 Service worker : permet d'installer le carnet comme une application
  et de l'ouvrir même sans connexion.

  Principe : on essaie toujours Internet d'abord (pour avoir la dernière version
  de livres.js), et si ça ne répond pas, on prend la copie gardée en mémoire.

  ⚠️ Après avoir modifié un fichier du site, pas besoin de toucher à ce fichier :
  la nouvelle version est récupérée automatiquement à la prochaine ouverture.
*/

const CACHE = "carnet-v4";

// Fichiers gardés dès l'installation, pour que l'application s'ouvre hors connexion
const FICHIERS = [
    "./",
    "./index.html",
    "./librairie.html",
    "./recommandations.html",
    "./calendrier.html",
    "./succes.html",
    "./livre.html",
    "./idees.html",
    "./style.css",
    "./livres.js",
    "./couvertures.js",
    "./decorations.js",
    "./app.js",
    "./config.js",
    "./ui.js",
    "./communaute.js",
    "./suivi.js",
    "./pile.js",
    "./librairie.js",
    "./calendrier.js",
    "./succes.js",
    "./fiche-communaute.js",
    "./idees.js",
    "./manifest.webmanifest",
    "./icones/icone-192.png",
    "./icones/icone-512.png",
    "./icones/apple-touch-icon.png"
];

self.addEventListener("install", event => {
    event.waitUntil(
        caches.open(CACHE).then(cache => cache.addAll(FICHIERS)).then(() => self.skipWaiting())
    );
});

// Supprimer les anciennes copies quand le nom du cache change
self.addEventListener("activate", event => {
    event.waitUntil(
        caches.keys()
            .then(noms => Promise.all(noms.filter(n => n !== CACHE).map(n => caches.delete(n))))
            .then(() => self.clients.claim())
    );
});

self.addEventListener("fetch", event => {
    const requete = event.request;
    if (requete.method !== "GET") return;

    const url = new URL(requete.url);
    // Les fichiers d'autres sites (polices, Open Library) passent directement par Internet
    if (url.origin !== self.location.origin) return;

    event.respondWith(
        // "no-cache" : on redemande toujours la dernière version au serveur (sinon le
        // téléphone peut garder une ancienne copie jusqu'à 10 minutes sur GitHub Pages)
        fetch(requete, { cache: "no-cache" })
            .then(reponse => {
                // On garde une copie à jour de ce qui a bien été chargé (pages, styles, couvertures…)
                if (reponse.ok) {
                    const copie = reponse.clone();
                    caches.open(CACHE).then(cache => cache.put(requete, copie));
                }
                return reponse;
            })
            .catch(async () => {
                // Hors connexion : on prend la copie gardée en mémoire.
                // "ignoreSearch" pour que livre.html?id=… retrouve livre.html
                const enCache = await caches.match(requete) ||
                                await caches.match(requete, { ignoreSearch: true });
                if (enCache) return enCache;
                if (requete.mode === "navigate") return caches.match("./index.html");
                return Response.error();
            })
    );
});
