// Original public descriptions. Published edits are stored separately in Neon.
const initialCatalog = (() => {
  const products = typeof module === 'undefined' ? projects : require('./projects.js');
  const extra = {
    'fsim-replay': {
      status:'beta',compat:'MSFS 2024 · PC',version:'0.15.15',date:'2026-12-11',
      requirements:['Microsoft Flight Simulator 2024 sur PC.','Microsoft Flight Simulator 2024 on PC.'],
      guide:['Consultez la version proposée sur le site de FSim Replay. Une fois le panneau installé, ouvrez-le depuis la barre d’outils du simulateur. Dans Vols, choisissez un trajet puis Charger pour le revoir.','Check the build offered on the FSim Replay website. Once installed, open the panel from the simulator toolbar. Select a recording under Flights, then choose Load.'],
      changes:['Ajustement de la vue hublot du 737 PMDG et prolongation du plan final de l’atterrissage.','Revised the PMDG 737 window view and extended the final landing shot.'],
      links:[{type:'website',url:['https://fsimreplay.com/fr/','https://fsimreplay.com/']}],video:'/assets/video/map-fr.mp4'
    },
    dakar:{
      compat:'MSFS 2024',version:'0.1.0',size:'30.8 MB',
      requirements:['Scène autonome pour MSFS 2024. Dakar-Yoff est facultatif.','Standalone MSFS 2024 scenery. Dakar-Yoff is optional.'],
      guide:['Fermez le simulateur. Extrayez le dossier cpteale-scenery-dakar-palais de l’archive dans Community. Redémarrez puis survolez la côte est du Plateau.','Close the simulator. Extract the cpteale-scenery-dakar-palais folder into Community. Restart and fly over the east coast of the Plateau district.'],
      changes:['Premier monument modélisé, le Palais de la République. Les vues présentées sont des rendus du modèle.','First landmark modelled, the Presidential Palace. The gallery shows renders of the model.']
    },
    'dakar-yoff':{
      version:'1.3.3',size:'347.6 MB',date:'2026-12-14',compat:'MSFS 2024',
      requirements:['MSFS 2024. Le profil GSX est indépendant de la scène.','MSFS 2024. The GSX profile is separate from the scenery.'],
      guide:['Fermez MSFS. Déplacez l’ancienne version du dossier cpteale-airport-gooy-dakar hors de Community avant d’y extraire la nouvelle. Vérifiez que manifest.json se trouve directement dans ce dossier.','Close MSFS. Move the old cpteale-airport-gooy-dakar folder out of Community before extracting the new version there. Check that manifest.json is directly inside the folder.'],
      changes:['Le périmètre se concentre sur les pistes, les voies de service et les abords du terminal. Les monuments de la ville restent indépendants.','The scenery covers the runways, service roads and terminal area. City landmarks are independent.']
    },
    'livrees-pmdg':{
      version:'2.1',compat:'MSFS 2024 · PC',size:'1.41 GB',
      requirements:['PMDG 777-300ER et PMDG Operations Center 3.','PMDG 777-300ER and PMDG Operations Center 3.'],
      guide:['Décompressez l’archive principale, puis importez le ZIP de la livrée dans PMDG Operations Center 3. Sélectionnez le 777-300ER et recherchez 6V-TRG.','Extract the main archive, then import the livery ZIP in PMDG Operations Center 3. Select the 777-300ER and look for 6V-TRG.'],
      changes:['Édition Teranga Prestige avec cabine et textures 8K.','Teranga Prestige edition with custom cabin and 8K textures.']
    },
    'overhead-777':{
      compat:'PMDG 777 · PC',
      requirements:['Un PC avec le PMDG 777 et une tablette avec navigateur sur le même réseau local.','A PC with the PMDG 777 and a tablet with a browser on the same local network.'],
      guide:['Lancez Overhead 777 sur le PC, puis scannez le code QR affiché avec la tablette. Chargez le PMDG 777 dans le simulateur. Gardez le code d’association privé.','Start Overhead 777 on your PC and scan the displayed QR code with your tablet. Load the PMDG 777 in the simulator. Keep the pairing code private.']
    },
    'flightsim-bridge':{
      compat:'Microsoft Flight Simulator',
      requirements:['Cockpit physique et simulateur sur PC. La liste des périphériques pris en charge sera précisée après les essais.','Home cockpit and PC simulator. Supported peripherals will be listed after testing.'],
      guide:['Pour vérifier la compatibilité de votre matériel, indiquez le modèle de la carte et de l’avion dans votre demande de support.','To check hardware compatibility, include your control board and aircraft models in your support request.']
    }
  };
  const news = [
    {id:'dakar-deux-scenes',date:'2026-12-14',product:'dakar-yoff',cover:'gooy-10',
      title:['Dakar-Yoff et le Plateau, deux scènes indépendantes','Dakar-Yoff and the Plateau, two independent sceneries'],
      summary:['La version 1.3.3 de GOOY se concentre sur l’aéroport.','GOOY version 1.3.3 focuses on the airport.'],
      body:['Les abords du terminal et les voies de service appartiennent à la scène de Dakar-Yoff. Au sud, le Palais de la République est le premier monument du projet urbain. Les deux scènes peuvent être installées séparément, selon la zone où vous volez.','Dakar-Yoff includes the terminal surroundings and service roads. To the south, the Presidential Palace is the first landmark in the city project. You can install the two sceneries independently, depending on where you fly.']},
    {id:'replay-hublot',date:'2026-12-11',product:'fsim-replay',cover:'fsim-debrief',
      title:['FSim Replay, les dernières secondes du vol','FSim Replay, the final seconds of flight'],
      summary:['Une vue hublot revue sur le 737 et un plan plus long à l’arrivée.','An updated 737 window view and a longer final landing shot.'],
      body:['Dans la version de travail 0.15.15, le cadrage de la vue passager sur le 737 PMDG a été revu pour mieux montrer l’aile. Le plan d’arrivée se prolonge de cinq secondes après le toucher pour suivre le début du roulage.','In development build 0.15.15, the PMDG 737 passenger view has been adjusted for a clearer view of the wing. The landing shot runs five seconds longer to show the start of the rollout.']}
  ];
  return {products:products.map(p=>({status:'development',links:[],...p,...extra[p.id]})),news};
})();
if (typeof module !== 'undefined') module.exports = initialCatalog;
