// A short note for each geologic period: what lived then, and what the world was like.
//
// The notes were written for this site, in plain words, for someone who has never heard of the
// period. Each was checked against the page it links to, where that page covers the point. What
// the continents were doing comes from the plate model the globe draws. None of this has been
// reviewed by a geoscientist yet.
//
// Keep each note to about 200 characters: it is read at a glance, beside the time.

const NPS = 'https://www.nps.gov/articles/000/';

export const PERIOD_NOTES = {
  Tonian: {
    note: 'Life is small and simple: bacteria and algae in the seas, and bare rock on land. Most of the continents sit together in one supercontinent, Rodinia, which begins to pull apart.',
    more: ['UC Museum of Paleontology', 'https://ucmp.berkeley.edu/precambrian/proterozoic.php'],
  },
  Cryogenian: {
    note: 'The deepest freeze known. Twice, ice spreads from the poles to the tropics, a state called Snowball Earth. Life holds on in the seas, and the first animals may date from this time.',
    more: ['Hoffman and others, 2017', 'https://doi.org/10.1126/sciadv.1600983'],
  },
  Ediacaran: {
    note: 'The first large living things appear in the seas: soft-bodied creatures shaped like fronds and discs. The land is still bare.',
    more: ['UC Museum of Paleontology', 'https://ucmp.berkeley.edu/vendian/ediacaran.php'],
  },
  Cambrian: {
    note: 'Animal life takes off. Within a few tens of millions of years the seas hold most of the major animal groups, among them trilobites and the first fish. The land is still bare.',
    more: ['National Park Service', `${NPS}cambrian-period.htm`],
  },
  Ordovician: {
    note: 'Sea life multiplies and the first coral reefs grow. Simple plants gain a first foothold on land. The period ends with an ice age and a mass extinction.',
    more: ['National Park Service', `${NPS}ordovician-period.htm`],
  },
  Silurian: {
    note: 'Fish with jaws appear. Small plants spread along the shores, and animals related to millipedes and spiders follow them onto land. Seas run high as the ice melts.',
    more: ['National Park Service', `${NPS}silurian-period.htm`],
  },
  Devonian: {
    note: "The age of fishes, from armored giants to the first sharks. On land the first forests grow, and four-legged animals appear at the water's edge. It ends in a mass extinction.",
    more: ['National Park Service', `${NPS}devonian-period.htm`],
  },
  Carboniferous: {
    note: 'Swamp forests of giant club mosses and ferns cover the lowlands, and their remains become coal. Giant dragonflies fly among the first reptiles. The continents are closing into one.',
    more: ['National Park Service', `${NPS}pennsylvanian-period.htm`],
  },
  Permian: {
    note: 'All the land is joined in one continent, Pangaea, with a dry interior. Reptiles and the forerunners of mammals rule it. The period ends with the worst mass extinction known.',
    more: ['National Park Service', `${NPS}permian-period.htm`],
  },
  Triassic: {
    note: 'Life rebuilds after the great extinction. The first dinosaurs and flying reptiles appear on Pangaea, and big reptiles take to the sea. Another mass extinction ends the period.',
    more: ['National Park Service', `${NPS}triassic-period.htm`],
  },
  Jurassic: {
    note: 'Dinosaurs rule the land, among them long-necked giants more than 25 meters long, and the first birds appear. Pangaea is splitting apart, and the Atlantic Ocean begins to open.',
    more: ['National Park Service', `${NPS}jurassic-period.htm`],
  },
  Cretaceous: {
    note: 'Seas stand high and flood the continents; one cuts North America in two. Flowering plants spread. The period ends when an asteroid strikes near Yucatán and the dinosaurs, except birds, die out.',
    more: ['National Park Service', `${NPS}cretaceous-period.htm`],
  },
  Paleogene: {
    note: 'With the great dinosaurs gone, mammals grow large and varied: early horses, whales, monkeys. Many modern kinds of birds appear. India runs into Asia.',
    more: ['National Park Service', `${NPS}paleogene-period.htm`],
  },
  Neogene: {
    note: 'The climate cools and dries, and grasslands replace forests. Horses, camels and cats spread across them. In Africa the line that leads to humans begins. North and South America join at Panama.',
    more: ['National Park Service', `${NPS}neogene-period.htm`],
  },
  Quaternary: {
    note: 'The ice ages. Ice sheets up to 3 kilometers thick spread and melt back many times, and sea level falls and rises with them. Mammoths and saber-toothed cats share the world with the first people.',
    more: ['National Park Service', `${NPS}quaternary-period.htm`],
  },
};
