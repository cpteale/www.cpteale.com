// Text pairs are [French, English]. Only screenshots and project renders go into the gallery.
const projects = [
  {
    id: "fsim-replay",
    category: "app",
    title: ["FSim Replay", "FSim Replay"],
    cover: "replay",
    summary: ["Rejouez vos vols et analysez vos atterrissages.", "Replay your flights and review each landing."],
    description: [
      "À quel moment avez-vous commencé l’arrondi ? FSim Replay, anciennement MSFSReplay, enregistre vos vols à 20 Hz dans MSFS 2024. Retrouvez un toucher des roues sur la chronologie, revoyez-le au ralenti et comparez vos approches. Vous pouvez même reprendre les commandes pour retenter l’atterrissage.",
      "When did you start your flare? FSim Replay, previously MSFSReplay, records flights at 20 Hz in MSFS 2024. Jump to touchdown on the timeline, watch in slow motion and compare approaches. You can even take the controls and try the landing again."
    ],
    images: [
      ["fsim-replay", "Panneau de lecture dans MSFS", "In-sim replay panel"],
      ["fsim-globe", "Vols enregistrés sur le globe", "Recorded flights on the globe"],
      ["fsim-debrief", "Données du toucher et du roulage", "Touchdown and rollout data"]
    ]
  },
  {
    id: "dakar",
    category: "scenery",
    title: ["Dakar, la ville", "Dakar City"],
    cover: "dakar",
    summary: ["Survolez le Palais de la République à Dakar-Plateau.", "Fly over the Presidential Palace in Dakar-Plateau."],
    description: [
      "Le Palais de la République est le premier bâtiment de cette scène urbaine pour MSFS 2024. Le drapeau sénégalais, le perron et la cour d’honneur permettent de le reconnaître à basse altitude. Au crépuscule, les éclairages de la façade prennent le relais.",
      "The Presidential Palace is the first building in this city scenery for MSFS 2024. Look for the Senegalese flag, the front steps and the courtyard on a low pass over Dakar-Plateau. At dusk, lights pick out the details of the façade."
    ],
    images: [
      ["palais", "Palais de la République, façade et cour d’honneur", "Presidential Palace and courtyard"],
      ["palais-survol", "Vue aérienne du modèle 3D", "Aerial view of the 3D model"],
      ["palais-nuit", "Éclairage du palais au crépuscule", "Palace lighting at dusk"]
    ]
  },
  {
    id: "livrees-pmdg",
    category: "livery",
    title: ["Livrées PMDG", "PMDG Liveries"],
    cover: "teranga",
    summary: ["Le Boeing 777 aux couleurs d’Air Sénégal.", "The Boeing 777 in Air Sénégal colours."],
    description: [
      "Teranga Prestige est une livrée fictive et non officielle pour le PMDG 777-300ER. Sur le fuselage, le nom Dakar et un baobab doré accompagnent l’immatriculation 6V-TRG. À bord, les textures 8K reprennent les motifs des tissus manjak jusque sur les sièges de la cabine.",
      "Teranga Prestige is an unofficial, fictional livery for the PMDG 777-300ER. Look for the name Dakar, a gold baobab and the registration 6V-TRG on the fuselage. Inside, the 8K textures draw on patterns from Manjak textiles throughout the cabin."
    ],
    images: [
      ["teranga", "Teranga Prestige, PMDG 777-300ER", "Teranga Prestige, PMDG 777-300ER"],
      ["cabine", "Accueil à bord du 6V-TRG", "Welcome aboard 6V-TRG"],
      ["economie", "Cabine de la classe économique", "Economy class cabin"]
    ]
  },
  {
    id: "dakar-yoff",
    category: "scenery",
    title: ["Dakar-Yoff • GOOY", "Dakar-Yoff • GOOY"],
    cover: "gooy-6",
    summary: ["L’aéroport Léopold-Sédar-Senghor dans MSFS.", "Léopold Sédar Senghor Airport in MSFS."],
    description: [
      "Depuis la finale jusqu’au poste de stationnement, retrouvez l’aéroport de Dakar-Yoff dans MSFS 2024. La scène réunit les pistes et voies de circulation, la tour de contrôle, les navettes et l’aérogare. Elle peut s’utiliser indépendamment de la scène de la ville.",
      "From final approach to the parking stand, explore Dakar-Yoff Airport in MSFS 2024. This scenery includes the runways and taxiways, control tower, shuttle buses and terminal. It works independently of the city scenery."
    ],
    images: [
      ["gooy-4", "Stationnement au poste J4", "Parked at stand J4"],
      ["gooy-6", "Navettes devant l’aérogare", "Shuttle buses outside the terminal"],
      ["gooy-10", "Tour de contrôle", "Control tower"],
      ["gooy-2", "En approche de Dakar-Yoff", "On approach to Dakar-Yoff"]
    ]
  },
  {
    id: "overhead-777",
    category: "app",
    title: ["Overhead 777", "Overhead 777"],
    cover: "overhead",
    summary: ["Pilotez les systèmes du 777 depuis votre tablette.", "Control 777 systems from your tablet."],
    description: [
      "Gardez les yeux sur la piste pendant que vous réglez les feux. Overhead 777 affiche les commandes du PMDG 777 dans le navigateur de votre tablette, sur le réseau local. Le panneau supérieur, le pilote automatique et les radios restent synchronisés avec le simulateur.",
      "Keep the runway in view while adjusting the lights. Overhead 777 puts the PMDG 777 controls in your tablet browser over your local network. The overhead panel, autopilot and radios stay in sync with the simulator."
    ],
    images: [
      ["overhead", "Panneau supérieur tactile", "Interactive overhead panel"],
      ["mcp", "MCP et EFIS au crépuscule", "MCP and EFIS at dusk"]
    ]
  },
  {
    id: "flightsim-bridge",
    category: "app",
    title: ["FlightSim Bridge", "FlightSim Bridge"],
    cover: "cockpit",
    summary: ["Reliez vos commandes physiques au simulateur.", "Connect your cockpit hardware to the simulator."],
    description: [
      "Le principe de FlightSim Bridge est de faire le lien entre les commandes du cockpit physique et Microsoft Flight Simulator. Vous actionnez un levier ou un interrupteur sur votre matériel et retrouvez le mouvement dans le cockpit virtuel.",
      "FlightSim Bridge connects your physical cockpit controls to Microsoft Flight Simulator. Move a lever or flip a switch on your hardware and see the action reflected in the virtual cockpit."
    ],
    images: [
      ["bridge", "FlightDeck Bridge, aperçu de l’interface Boeing", "FlightDeck Bridge, Boeing interface preview"]
    ]
  }
];
if (typeof module !== 'undefined') module.exports = projects;
