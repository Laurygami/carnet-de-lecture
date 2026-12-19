/*
  📚 Carnet de lecture — liste des livres

  Genres utilisés (un seul par livre, pour garder l'accueil lisible) :
    - Cosy fantasy
    - Cosy mystery
    - Dark romance
    - Fantasy
    - Feel-good
    - Grands classiques
    - Polar & thriller
    - Réalisme magique
    - Romance

  Type de livre (champ "type") : "Roman", "Manga" ou "BD".
  Il apparaît comme filtre sur l'accueil dès qu'il y a au moins deux types différents.

  Pour ajouter un livre : copier un bloc { ... }, changer l'id (unique, sans espace
  ni accent), et laisser "" pour un champ pas encore rempli.

  Couvertures : voir couvertures.js. Le plus simple est de déposer une image
  dans le dossier couvertures/ en la nommant comme l'id (ex. couvertures/1984.jpg).
  Le champ "isbn" (13 chiffres, au dos du livre) permet aussi de la trouver en ligne.
  On peut enfin ajouter un champ  couverture: "adresse-de-l-image"  à un livre.
*/

const livres = [

    /* ---------- Grands classiques ---------- */
    {
        id: "1984",
        titre: "1984",
        auteur: "George Orwell",
        isbn: "",
        genre: "Grands classiques",
        type: "Roman",
        resume: "En Océania, le Parti contrôle tout, jusqu'aux pensées, sous l'œil de Big Brother. Winston Smith, employé au ministère de la Vérité où il réécrit le passé, commence à douter. Sa liaison secrète avec Julia devient un acte de révolte.",
        personnages: ["Winston Smith", "Julia", "O'Brien", "Big Brother"],
        themes: ["Surveillance", "Manipulation de la vérité", "Liberté", "Totalitarisme"],
        avis: "Un roman marquant et toujours actuel."
    },
    {
        id: "2001_odyssee_espace",
        titre: "2001 : l’Odyssée de l’espace",
        auteur: "Arthur C. Clarke",
        isbn: "",
        genre: "Grands classiques",
        type: "Roman",
        resume: "Un mystérieux monolithe noir accompagne l'évolution de l'humanité, de la préhistoire jusqu'à la conquête spatiale. Quand un second monolithe est découvert sur la Lune, une mission part vers Saturne, pilotée par l'ordinateur HAL 9000.",
        personnages: ["David Bowman", "Frank Poole", "HAL 9000", "Heywood Floyd", "Guetteur de Lune"],
        themes: ["Évolution de l'humanité", "Intelligence artificielle", "Exploration spatiale", "Inconnu"],
        avis: ""
    },
    {
        id: "ile_mysterieuse",
        titre: "L’Île mystérieuse",
        auteur: "Jules Verne",
        isbn: "",
        genre: "Grands classiques",
        type: "Roman",
        resume: "Pendant la guerre de Sécession, cinq prisonniers s'évadent en ballon et s'échouent sur une île inconnue du Pacifique. Avec leur ingéniosité, ils y reconstruisent toute une civilisation, tandis qu'une présence invisible semble veiller sur eux.",
        personnages: ["Cyrus Smith", "Gédéon Spilett", "Pencroff", "Harbert", "Nab", "Top (le chien)", "Ayrton", "Le capitaine Nemo"],
        themes: ["Aventure", "Science et ingéniosité", "Survie", "Solidarité"],
        avis: ""
    },
    {
        id: "librairie_ambulante",
        titre: "La Librairie ambulante",
        auteur: "Christopher Morley",
        isbn: "9782385770372",
        genre: "Grands classiques",
        type: "Roman",
        resume: "Roger Mifflin sillonne la Nouvelle-Angleterre avec sa librairie sur roues. Il la vend à Helen McGill, 39 ans, lassée de tenir la ferme de son frère Andrew, devenu écrivain à succès. Helen prend la route à son tour, pour vivre enfin sa propre aventure.",
        personnages: ["Helen McGill", "Roger Mifflin", "Andrew McGill"],
        themes: ["Amour des livres", "Liberté", "Émancipation", "Voyage"],
        avis: ""
    },

    /* ---------- Romance ---------- */
    {
        id: "pumpkin_spice_cafe",
        titre: "Le Pumpkin Spice Café",
        auteur: "Laurie Gilmore",
        isbn: "",
        genre: "Romance",
        type: "Roman",
        resume: "Jeanie hérite du café de sa tante à Dream Harbor, une petite ville de Nouvelle-Angleterre, et quitte son travail de bureau pour repartir de zéro. Elle y croise Logan, un fermier bourru qui fuit les commérages… mais ne peut pas s'empêcher de penser à elle.",
        personnages: ["Jeanie", "Logan", "Les habitants de Dream Harbor"],
        themes: ["Nouveau départ", "Petite ville chaleureuse", "Ronchon x rayon de soleil", "Automne cosy"],
        avis: "Un style simple mais percutant."
    },
    {
        id: "librairie_cinnamon_roll",
        titre: "La Librairie du Cinnamon Roll",
        auteur: "Laurie Gilmore",
        isbn: "9791033922100",
        genre: "Romance",
        type: "Roman",
        resume: "Tome 2 de Dream Harbor. Hazel, la libraire, trouve des messages codés cachés dans les livres de sa boutique. Elle se lance dans une chasse au trésor à travers la ville… avec Noah, qui n'était pas du tout prévu au programme.",
        personnages: ["Hazel", "Noah", "Les habitants de Dream Harbor"],
        themes: ["Chasse au trésor", "Petite ville chaleureuse", "Livres", "Opposés qui s'attirent"],
        avis: ""
    },

    /* ---------- Dark romance ---------- */
    {
        id: "accords_malsains",
        titre: "Accords malsains",
        auteur: "Shay Carrot",
        isbn: "9791035945008",
        genre: "Dark romance",
        type: "Roman",
        resume: "Au contact de Rayan, un homme sulfureux et sans limites, la vie de l'héroïne bascule dans un univers sombre et dangereux, où le surnaturel finit par s'inviter.",
        personnages: ["Rayan", "L'héroïne"],
        themes: ["Relation toxique", "Danger", "Surnaturel"],
        avis: ""
    },
    {
        id: "oyabun",
        titre: "Oyabun, le Dragon d'Obi",
        auteur: "Nastasia Hill",
        isbn: "9782957867097",
        genre: "Dark romance",
        type: "Roman",
        resume: "Tome compagnon de « Yakuza, la Bête d'Obi ». Akiko, qui se remet à peine d'une agression, est mariée de force à Hisaichi, numéro deux du clan Obi. Elle doit choisir : tenter de fuir cette cage dorée, ou apprivoiser le Dragon d'Obi.",
        personnages: ["Akiko", "Hisaichi"],
        themes: ["Mafia japonaise", "Mariage arrangé", "Liberté", "Pouvoir"],
        avis: ""
    },

    /* ---------- Polar & thriller ---------- */
    {
        id: "christmas_time_to_kill",
        titre: "Christmas, Time to Kill",
        auteur: "S. Okeanos",
        isbn: "",
        genre: "Polar & thriller",
        type: "Roman",
        resume: "Depuis quinze ans, le « Boucher de Noël » fait une victime à New York à chaque fin d'année. Quand Raven, une jeune profileuse, rejoint l'enquête comme consultante, les meurtres se mettent à s'accélérer.",
        personnages: ["Raven", "Le Boucher de Noël"],
        themes: ["Tueur en série", "Profilage", "Noël", "Suspense"],
        avis: ""
    },
    {
        id: "strange_pictures",
        titre: "Strange Pictures",
        auteur: "Uketsu",
        isbn: "",
        genre: "Polar & thriller",
        type: "Roman",
        resume: "Des dessins en apparence banals, comme ceux d'une femme enceinte publiés sur un blog, cachent des secrets inquiétants. Le lecteur mène l'enquête : chaque image est un indice à décrypter.",
        personnages: ["Plusieurs enquêteurs amateurs", "Les auteurs des dessins"],
        themes: ["Énigme visuelle", "Horreur psychologique", "Secrets", "Enquête"],
        avis: ""
    },
    {
        id: "strange_houses",
        titre: "Strange Houses",
        auteur: "Uketsu",
        isbn: "9782021602722",
        genre: "Polar & thriller",
        type: "Roman",
        resume: "Un auteur passionné d'occulte examine le plan d'une maison de Tokyo qu'un ami veut acheter. Avec l'architecte Kurihara, il y repère des espaces inexplicables… et une hypothèse terrifiante sur ce qui s'y est passé.",
        personnages: ["Le narrateur (Uketsu)", "Kurihara", "Yanaoka", "Yuzuki Miyae"],
        themes: ["Plans à décrypter", "Horreur", "Secrets de famille", "Enquête"],
        avis: ""
    },

    /* ---------- Cosy mystery ---------- */
    {
        id: "meurtre_festival_citrouilles",
        titre: "Meurtre au festival des citrouilles",
        auteur: "Ava Manceau",
        isbn: "9798193336426",
        genre: "Cosy mystery",
        type: "Roman",
        resume: "Tome 1 des Mystères de Little Bramble. À 29 ans, Poppy Fairchild quitte Londres et les plateaux de tournage pour réaliser son rêve dans un adorable village des Cotswolds. Mais le festival des citrouilles tourne au drame, et Poppy se retrouve à mener l'enquête.",
        personnages: ["Poppy Fairchild", "Les habitants de Little Bramble"],
        themes: ["Village anglais", "Automne", "Livres", "Romance tout en douceur"],
        avis: ""
    },
    {
        id: "histoires_kaede",
        titre: "Les histoires de Kaede",
        auteur: "Masateru Konishi",
        isbn: "9782702190609",
        genre: "Cosy mystery",
        type: "Roman",
        resume: "Kaede, jeune institutrice timide à Tokyo, trouve d'étranges coupures de journaux glissées dans un livre d'occasion. Pour percer le mystère, elle fait appel à son grand-père, fin limier et grand amateur de romans policiers classiques.",
        personnages: ["Kaede", "Son grand-père"],
        themes: ["Énigmes", "Romans policiers", "Lien grand-père / petite-fille", "Imagination"],
        avis: ""
    },

    /* ---------- Cosy fantasy ---------- */
    {
        id: "petite_boutique_sortileges",
        titre: "La Petite Boutique de Sortilèges",
        auteur: "Sarah Beth Durst",
        isbn: "9791028124090",
        genre: "Cosy fantasy",
        type: "Roman",
        resume: "Quand la Grande Bibliothèque part en fumée lors d'une révolution, la bibliothécaire Kiela fuit avec Caz, une plante araignée douée de parole, et une pile de livres de sorts. Sur son île natale, elle ouvre une boutique de confitures… qui vend aussi, en secret, des sortilèges interdits.",
        personnages: ["Kiela", "Caz (la plante)", "Larran"],
        themes: ["Livres et savoir", "Nouveau départ", "Magie du quotidien", "Amitié"],
        avis: ""
    },
    {
        id: "magasin_jours_pluie",
        titre: "Le magasin qui n’ouvre que les jours de pluie",
        auteur: "Yeong-Gwang You",
        isbn: "9782221274705",
        genre: "Cosy fantasy",
        type: "Roman",
        resume: "Serin vit avec sa mère dans la pauvreté. Après avoir écrit une lettre racontant ses malheurs, elle reçoit un ticket doré pour un marché magique, ouvert seulement le premier jour de la saison des pluies, où l'on peut échanger son malheur contre une vie meilleure. Mais il faut choisir à temps, sous peine d'y rester piégée.",
        personnages: ["Serin", "Sa mère", "Les dokkaebi (esprits du folklore coréen)"],
        themes: ["Bonheur", "Accepter sa vie", "Courage", "Folklore coréen"],
        avis: ""
    },
    {
        id: "auberge_magique",
        titre: "Tenir une auberge magique : guide de survie pour sorcières",
        auteur: "Sangu Mandanna",
        isbn: "9782371024601",
        genre: "Cosy fantasy",
        type: "Roman",
        resume: "Sera Swan était l'une des sorcières les plus puissantes du pays, jusqu'à ce qu'elle ramène sa grand-tante d'entre les morts. Privée de presque toute sa magie et bannie de sa Guilde, elle tient une auberge enchantée avec une drôle de bande de pensionnaires. Un vieux sort pourrait tout lui rendre… et l'historien Luke Larsen sait peut-être comment le lancer.",
        personnages: ["Sera Swan", "Jasmine (sa grand-tante)", "Luke Larsen", "Un renard qui parle", "Les pensionnaires de l'auberge"],
        themes: ["Famille choisie", "Seconde chance", "Magie perdue", "Romance"],
        avis: ""
    },
    {
        id: "rewitched",
        titre: "Rewitched",
        auteur: "Lucy Jane Wood",
        isbn: "9782290443897",
        genre: "Cosy fantasy",
        type: "Roman",
        resume: "Belladonna « Belle » Blackthorn est une sorcière qui a un peu perdu son étincelle, entre son travail à la librairie et ses doutes. À la veille de ses 30 ans, son assemblée la convoque pour une épreuve : si elle ne retrouve pas sa magie, elle la perdra pour toujours.",
        personnages: ["Belle Blackthorn", "Sa mère", "Le fantôme de sa grand-mère", "Son mentor", "Son protecteur"],
        themes: ["Confiance en soi", "Famille choisie", "Automne cosy", "Romance lente"],
        avis: ""
    },
    {
        id: "hazel_fairwood",
        titre: "La Fabuleuse Histoire d'Hazel Fairwood",
        auteur: "Élise Sardan",
        isbn: "9782959642401",
        genre: "Cosy fantasy",
        type: "Roman",
        resume: "Hazel, 27 ans, hérite du cottage de son oncle Bob à Spellwick-by-the-sea, le village de son enfance sur la côte anglaise. Sur place, surprise : elle est sorcière, elle a hérité d'un chat qui parle (snob et autoritaire), et le patron du pub a un sourire ravageur.",
        personnages: ["Hazel Fairwood", "Son chat familier", "Archibald", "L'oncle Bob"],
        themes: ["Village magique", "Héritage", "Se découvrir", "Humour"],
        avis: ""
    },

    /* ---------- Fantasy ---------- */
    {
        id: "fiancee_dieu_mer",
        titre: "La Fiancée du Dieu de la mer",
        auteur: "Axie Oh",
        isbn: "9782371023727",
        genre: "Fantasy",
        type: "Roman",
        resume: "Chaque année, une jeune fille est sacrifiée au Dieu de la mer pour calmer les tempêtes. Pour sauver son frère, Mina se jette à l'eau à la place de la fiancée choisie. Dans le royaume des esprits, elle découvre un dieu endormi par une malédiction, et n'a qu'un mois pour la briser.",
        personnages: ["Mina", "Shin", "Shim Cheong", "Joon", "Le Dieu de la mer"],
        themes: ["Mythologie coréenne", "Destin et libre arbitre", "Famille", "Sacrifice"],
        avis: ""
    },
    {
        id: "derniers_jours_monde_oublie",
        titre: "Derniers jours d’un monde oublié",
        auteur: "Chris Vuklisevic",
        isbn: "9782073025357",
        genre: "Fantasy",
        type: "Roman",
        resume: "Depuis trois siècles, l'île de Sheltel se croit la seule rescapée de la Grande Nuit. Un jour, un navire pirate apparaît à l'horizon. La sorcière qui veille sur l'île, une pirate impitoyable et un vieux marchand sans scrupules vont, malgré eux, précipiter la fin de leur monde.",
        personnages: ["La Main (la sorcière)", "La pirate", "Arthur Pozar"],
        themes: ["Fin d'un monde", "Pouvoir", "Secrets", "Dark fantasy"],
        avis: ""
    },

    /* ---------- Réalisme magique ---------- */
    {
        id: "tant_cafe_encore_chaud",
        titre: "Tant que le café est encore chaud",
        auteur: "Toshikazu Kawaguchi",
        isbn: "",
        genre: "Réalisme magique",
        type: "Roman",
        resume: "Dans un petit café de Tokyo, une chaise permet de voyager dans le temps. Les règles sont strictes : on ne peut rien changer au présent, et il faut revenir avant que le café refroidisse. Quatre femmes tentent pourtant l'expérience.",
        personnages: ["Kazu Tokita", "Nagare Tokita", "Kei", "Fumiko", "Kōtake", "Hirai"],
        themes: ["Regrets", "Temps qui passe", "Amour", "Famille"],
        avis: ""
    },
    {
        id: "cafe_temps_retrouve",
        titre: "Le Café du temps retrouvé",
        auteur: "Toshikazu Kawaguchi",
        isbn: "9782226475343",
        genre: "Réalisme magique",
        type: "Roman",
        resume: "Tome 2 de « Tant que le café est encore chaud ». Retour au café Funiculi Funicula, où quatre nouveaux clients veulent remonter le temps : revoir un ami disparu, parler une dernière fois à sa mère…",
        personnages: ["Kazu Tokita", "Nagare Tokita", "Gōtarō", "Yukio", "Les clients du café"],
        themes: ["Regrets", "Deuil", "Vivre le présent", "Famille"],
        avis: ""
    },
    {
        id: "merveilleux_restaurant_souvenirs",
        titre: "Le merveilleux restaurant des souvenirs",
        auteur: "Yuta Takahashi",
        isbn: "9782381226729",
        genre: "Réalisme magique",
        type: "Roman",
        resume: "Au bord de la mer, près de Tokyo, le restaurant Chibineko sert des repas du souvenir : tant que le plat est chaud, on peut revoir un être disparu. Kotoko, qui se sent coupable de la mort de son frère, vient y chercher un dernier moment avec lui.",
        personnages: ["Kotoko", "Kai (le chef)", "Chibi (le chaton)"],
        themes: ["Deuil", "Culpabilité", "Cuisine et souvenirs", "Savourer l'instant"],
        avis: ""
    },
    {
        id: "dernier_train_kamakura",
        titre: "Dernier train pour Kamakura",
        auteur: "Takeshi Murase",
        isbn: "9782493816955",
        genre: "Réalisme magique",
        type: "Roman",
        resume: "Deux mois après le déraillement d'un train qui a endeuillé des dizaines de familles, une rumeur court : la nuit, un train mystérieux remonterait la ligne de Kamakura avec les passagers disparus à son bord. Chacun espère pouvoir dire adieu à ceux qu'il a perdus.",
        personnages: ["Tomoko", "Misako", "Le conducteur du train", "Les familles des passagers"],
        themes: ["Deuil", "Adieux", "Vivre l'instant présent", "Roman choral"],
        avis: ""
    },
    {
        id: "chat_sauver_livres",
        titre: "Le Chat qui voulait sauver les livres",
        auteur: "Sōsuke Natsukawa",
        isbn: "",
        genre: "Réalisme magique",
        type: "Roman",
        resume: "Rintarō, lycéen renfermé, s'apprête à fermer la librairie d'occasion de son grand-père qui vient de mourir. Surgit alors un chat tigré qui parle et exige son aide pour sauver des livres maltraités ou oubliés, à travers quatre labyrinthes étranges.",
        personnages: ["Rintarō Natsuki", "Le Tigre (le chat)", "Sayo Yuzuki", "Ryōta Akiba"],
        themes: ["Amour des livres", "Deuil", "Courage", "Amitié"],
        avis: ""
    },
    {
        id: "the_pour_les_fantomes",
        titre: "Du thé pour les fantômes",
        auteur: "Chris Vuklisevic",
        isbn: "",
        genre: "Réalisme magique",
        type: "Roman",
        resume: "Agonie est sorcière, Félicité parle aux fantômes. Trente ans de silence séparent les deux sœurs, mais la mort brutale de leur mère les oblige à se retrouver… et à affronter les secrets de leur famille.",
        personnages: ["Agonie", "Félicité", "Leur mère"],
        themes: ["Sœurs", "Secrets de famille", "Fantômes", "Transmission"],
        avis: ""
    },
    {
        id: "cite_murs_incertains",
        titre: "La Cité aux murs incertains",
        auteur: "Haruki Murakami",
        isbn: "",
        genre: "Réalisme magique",
        type: "Roman",
        resume: "À 17 ans, le narrateur est amoureux d'une jeune fille qui lui parle d'une cité entourée de hauts murs, où vivrait son vrai moi. Puis elle disparaît. Il la cherche dans la Cité, où il perd son ombre et devient liseur de rêves dans une bibliothèque. Des années plus tard, il dirige une petite bibliothèque de montagne, toujours hanté par elle.",
        personnages: ["Le narrateur", "La jeune fille", "L'ombre du narrateur", "M. Koyasu", "Le garçon à la parka Yellow Submarine"],
        themes: ["Amour perdu", "Rêve et réalité", "Identité", "Solitude"],
        avis: ""
    },

    /* ---------- Feel-good ---------- */
    {
        id: "restaurant_recettes_oubliees_1",
        titre: "Le restaurant des recettes oubliées",
        auteur: "Hisashi Kashiwai",
        isbn: "9782290393413",
        genre: "Feel-good",
        type: "Roman",
        resume: "Dans une ruelle de Kyoto, un petit restaurant sans enseigne cache une agence de « détectives culinaires ». Nagare, ancien policier, et sa fille Koishi aident leurs clients à retrouver le goût d'un plat qui a marqué leur vie. Six histoires, six recettes.",
        personnages: ["Nagare Kamogawa", "Koishi Kamogawa", "Hirune (le chat)", "Les clients du restaurant"],
        themes: ["Cuisine japonaise", "Souvenirs", "Enquête", "Relation père-fille"],
        avis: ""
    },
    {
        id: "restaurant_recettes_oubliees_2",
        titre: "Le restaurant des recettes oubliées - Deuxième service",
        auteur: "Hisashi Kashiwai",
        isbn: "9782493816252",
        genre: "Feel-good",
        type: "Roman",
        resume: "Retour au restaurant des Kamogawa à Kyoto. Six nouveaux clients viennent demander à Nagare et Koishi de retrouver un plat de leur passé, et avec lui un morceau de leur histoire.",
        personnages: ["Nagare Kamogawa", "Koishi Kamogawa", "Hirune (le chat)", "Les clients du restaurant"],
        themes: ["Cuisine japonaise", "Souvenirs", "Nostalgie", "Nouveaux départs"],
        avis: ""
    },
    {
        id: "bibliotheque_reves_secrets",
        titre: "La Bibliothèque des rêves secrets",
        auteur: "Michiko Aoyama",
        isbn: "",
        genre: "Feel-good",
        type: "Roman",
        resume: "Dans une petite bibliothèque de quartier à Tokyo, l'imposante Sayuri Komachi écoute ceux qui viennent la voir, tous à un tournant de leur vie. À chacun, elle conseille un livre inattendu et offre un petit objet en feutrine qui les aide à repartir.",
        personnages: ["Sayuri Komachi", "Nozomi", "Tomoka", "Ryō", "Natsumi", "Hiroya", "Masao"],
        themes: ["Pouvoir des livres", "Écoute", "Reconversion", "Sens de la vie"],
        avis: ""
    },
    {
        id: "jeudi_saveur_chocolat",
        titre: "Un jeudi saveur chocolat",
        auteur: "Michiko Aoyama",
        isbn: "9782493816214",
        genre: "Feel-good",
        type: "Roman",
        resume: "À Tokyo, caché à l'ombre des cerisiers au bord d'une petite rivière, le Café Marble voit passer des clients dont les vies se croisent. Douze tranches de vie reliées entre elles, qui invitent à trouver le bonheur dans les petites choses.",
        personnages: ["Le patron du Café Marble", "Les clients du café"],
        themes: ["Petits bonheurs", "Liens invisibles", "Roman choral", "Japon"],
        avis: ""
    },
    {
        id: "lundi_parfum_matcha",
        titre: "Un lundi parfum matcha",
        auteur: "Michiko Aoyama",
        isbn: "9782493816375",
        genre: "Feel-good",
        type: "Roman",
        resume: "Suite d'« Un jeudi saveur chocolat ». Un lundi, le patron du Café Marble organise une dégustation de thé. De Tokyo à Kyoto, de janvier à décembre, douze histoires se croisent sous le regard d'un chat blanc comme neige.",
        personnages: ["Le patron du Café Marble", "Un chat blanc", "Les clients du café"],
        themes: ["Relations humaines", "Thé et saisons", "Roman choral", "Seconde chance"],
        avis: ""
    },
    {
        id: "foret_clair_de_lune",
        titre: "La Forêt au clair de lune",
        auteur: "Michiko Aoyama",
        isbn: "9782493816443",
        genre: "Feel-good",
        type: "Roman",
        resume: "Passionné par la Lune, Taketori Okina anime un podcast écouté dans tout le Japon. Ses auditeurs, chacun à un tournant de sa vie (dont une lycéenne qui rêve d'indépendance), trouvent dans sa voix de quoi imaginer un nouveau départ.",
        personnages: ["Taketori Okina", "Ses auditeurs"],
        themes: ["Nouveaux départs", "Liens parents-enfants", "La Lune", "Roman choral"],
        avis: ""
    },
    {
        id: "au_prochain_arret",
        titre: "Au prochain arrêt",
        auteur: "Hiro Arikawa",
        isbn: "9782330150129",
        genre: "Feel-good",
        type: "Roman",
        resume: "Sur la petite ligne de train Hankyu Imazu, entre Takarazuka et Nishinomiya, chaque chapitre est une station. Des passagers se croisent, se parlent et changent un peu la vie les uns des autres, à l'aller au printemps puis au retour en automne.",
        personnages: ["Les passagers de la ligne Hankyu Imazu"],
        themes: ["Rencontres", "Hasard", "Voyage", "Bienveillance"],
        avis: ""
    },
    {
        id: "ile_battements_coeur",
        titre: "L’Île des battements de cœur",
        auteur: "Laura Imai Messina",
        isbn: "",
        genre: "Feel-good",
        type: "Roman",
        resume: "À la mort de sa mère, Shūichi, illustrateur d'une quarantaine d'années, revient dans la maison de son enfance près de Tokyo. Il y croise Kenta, un garçon de 8 ans qui semble avoir connu sa mère. Leur amitié les mène jusqu'à l'île de Teshima, où sont conservés les battements de cœur de milliers de personnes.",
        personnages: ["Shūichi", "Kenta"],
        themes: ["Deuil", "Souvenirs", "Amitié réparatrice", "Vivre le présent"],
        avis: ""
    },
    {
        id: "memoires_chat",
        titre: "Les Mémoires d’un chat",
        auteur: "Hiro Arikawa",
        isbn: "",
        genre: "Feel-good",
        type: "Roman",
        resume: "Nana, un chat errant recueilli par Satoru, raconte le voyage qu'ils font ensemble à travers le Japon. Satoru cherche à qui confier son compagnon et revoit, en chemin, les amis de sa vie. Le chat finit par comprendre pourquoi.",
        personnages: ["Nana (le chat)", "Satoru", "Les amis de Satoru"],
        themes: ["Amitié humain-animal", "Voyage", "Souvenirs", "Adieux"],
        avis: ""
    },
    {
        id: "elle_son_chat",
        titre: "Elle et son chat",
        auteur: "Makoto Shinkai et Naruki Nagakawa",
        isbn: "9782487606104",
        genre: "Feel-good",
        type: "Roman",
        resume: "Dans un même quartier de Tokyo, quatre chats racontent la vie des jeunes femmes avec qui ils vivent. Le premier, Chobi, a été recueilli par Miyu un jour de pluie au début du printemps. Femmes et chats s'aident à traverser la solitude.",
        personnages: ["Miyu", "Chobi (son chat)", "Trois autres chats et leurs maîtresses"],
        themes: ["Solitude", "Lien avec les animaux", "Entraide", "Douceur du quotidien"],
        avis: ""
    },
    {
        id: "et_si_je_netais_pas_dieu",
        titre: "Et si je n’étais pas dieu ?",
        auteur: "Stefania Gander",
        isbn: "",
        genre: "Feel-good",
        type: "Roman",
        resume: "Un chat d'appartement raconte sa vie depuis le jour de son adoption : ses humains, leurs « bisous », la chasse aux croquettes… Persuadé d'être le centre du monde, il commence à se poser une drôle de question.",
        personnages: ["Le chat narrateur", "Maman Mimì", "Ses humains"],
        themes: ["Humour", "Vie avec un chat", "Point de vue animal", "Tendresse"],
        avis: ""
    }
];
