// Only reviewed public files and assets belong in an artifact or local preview.
export const publicFiles = [
  'CNAME', 'index.html', '404.html',
  'assets/site.css', 'assets/home.js', 'assets/clipboard.js',
  'assets/sky-game.js', 'assets/sky-game.css', 'assets/local-conditions.js',
  'assets/compass.svg', 'assets/constellation-card.png',
];

// Keep local development of the archived game separate from release builds.
export const journeyFiles = [
  'assets/passage.css',
  'journey/index.html', 'journey/ui.css', 'journey/ui.js', 'journey/game.js',
  'journey/places.js', 'journey/language.js', 'journey/motion.js', 'journey/world.js', 'journey/paper.js',
  'journey/relief-data.js', 'journey/topography.js', 'journey/weathering.js', 'journey/horizon.js',
  'journey/eastern.js', 'journey/hail.js', 'journey/daylight.js',
  'journey/flight.js', 'journey/air.js', 'journey/air-land.js', 'journey/district-grid.js', 'journey/falcon.js', 'journey/paper-flight.js',
  'journey/land.js', 'journey/scenery.js', 'journey/courtyard.js', 'journey/oasis.js', 'journey/coast.js', 'journey/old-towns.js',
  'journey/highlands.js', 'journey/atmosphere.js', 'journey/effects.js',
  'journey/sounds.js', 'journey/traveller.js', 'journey/saddlery.js', 'journey/wildlife.js',
  'journey/experience.js', 'journey/barriers.js', 'journey/quality.js', 'journey/district-worker.js', 'journey/streaming.js',
  'journey/materials.js', 'journey/plumes.js', 'journey/reception.js', 'journey/tide.js',
  'journey/materials/CREDITS.txt', 'journey/materials/plumage.webp', 'journey/materials/saddlework.webp',
  'journey/materials/masonry.webp', 'journey/materials/footing.webp', 'journey/materials/erosion.webp',
  'journey/materials/moonlight.webp',
  'journey/tailor.js', 'journey/materials/traveller.webp', 'journey/harbour.js', 'journey/encounters.js',
  'journey/materials/afterglow.webp', 'journey/materials/daylight.webp', 'journey/materials/starlight.webp',
  'journey/materials/basalt.webp', 'journey/materials/earth.webp', 'journey/materials/palm.webp',
  'journey/materials/plaster.webp', 'journey/materials/sand.webp', 'journey/materials/trail.webp',
  'journey/materials/fibres.webp', 'journey/materials/strata.webp',
  'journey/materials/setts.webp', 'journey/materials/teak.webp',
  'journey/materials/keepsakes-a.webp', 'journey/materials/keepsakes-b.webp',
  'journey/materials/copper.webp', 'journey/materials/timber.webp', 'journey/materials/adobe.webp', 'journey/materials/swell.webp',
  'journey/journal.js', 'journey/field-guide.js', 'journey/stories.js', 'journey/finds.js',
  'journey/lens.js', 'journey/drapery.js', 'journey/groves.js',
  'journey/vendor/three.js', 'journey/vendor/three.LICENSE.txt'
];
