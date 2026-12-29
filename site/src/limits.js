// What to keep in mind about what the globe shows. One list, read by the Sources sheet in the app and by
// the methods page, so the two cannot drift apart. Each is a full sentence or two in plain words.
import { MOMENTS } from './moments.js';
import { STORIES } from './stories.js';

export const LIMITS = [
  "Back to 540 million years ago the globe draws land, sea and ice from maps of each age, about 5 million years apart, with detail of about 100 km. Between two maps it blends their heights, so a shoreline moves smoothly; the real one may have moved in fits.",
  "Those maps were drawn with a different plate model from the one that moves this globe. Each was brought back to where its ground is today and is carried on this globe's plates, so shores and plates cannot drift apart. Where the two models disagree about a continent's edge, the nearest reading within 400 km is continued.",
  "The thin outlines are today's coasts and country borders, carried on the plates to help find places. They show where that ground is, not what was there: a border drawn across Pangaea is 250 million years early. Borders are as Natural Earth draws them and are not a statement about any disputed line. \"Outlines\", at the corner of the globe, turns them off.",
  "The plates view draws each plate and its boundaries as the plate model defines them. A double line is a ridge or a rift, where plates part. A line with teeth is a trench, where one plate sinks; the teeth point at the plate that rides over. A single line is a fault or any other boundary. The tints mean nothing: they only tell neighbors apart, and with seven tints a few neighbors match.",
  "Ocean plates older than the sea floor that survives, about 180 million years, are worked out from indirect evidence. Their boundaries are drawn dashed, and dotted before 540 million years ago, like the rest of the globe's lines.",
  "A streak is the path a spot took over the 10 million years before the moment shown, as this model moves it. The model measures motion against the Earth's spin axis, which is what magnetism in rocks records. Measured against the deep mantle, or by GPS today, the same plates move in other directions and at other speeds, so a streak is not a plate's speed as a textbook gives it. How plates move against each other does not depend on the yardstick.",
  "A place's speed, and how far it has traveled, are measured against the deep mantle, as a second published model places it. A place's latitude, and its trail on the globe, are measured against the spin axis. So a change in latitude, or the trail's length, need not agree with that distance, and can be larger than it. A speed is an average over 5 million years, or over the last 2.5 million for today. The speed is given back to 180 million years ago, where the sea floor's record ends. The distance is given only at today, for that whole span. Neither is given ahead of today.",
  "Plate outlines are today's shapes, and crust has been squeezed and stretched since, so moved back they leave cracks. Cracks are filled from the same maps for up to 300 km. Where the old maps say nothing about a piece of crust, the globe keeps today's surface there.",
  "Nearly all sea floor older than about 180 million years has since sunk into the mantle. Where lost sea floor was, the globe shows one plain tone.",
  "Land can be lost too. Where continents have collided, the edge that arrived first has gone under the other or been crumpled into mountains, and the globe cannot draw it. So India is shown with open water between it and Asia until about 30 million years ago, though its leading edge met Asia about 50 million years ago.",
  "Sea floor that still exists is drawn with the shapes it has today, carried back on its plate. A chain of seamounts that grew later rides back with it as if it had always been there. Its colors exaggerate, too: a rise is tinted shallower than it is and a trench deeper, so that their shapes show through the water.",
  "Ahead of today the globe shows published scenarios, not a forecast. Davies, Green and Duarte worked out four ways the next supercontinent could form, each from a different assumption about which oceans close. The globe draws each as published, and the site ranks none of them: the timeline forks, and the visitor picks.",
  "To 25 million years ahead three of the four scenarios move the continents the same way, within about 13 km, so the timeline shows one line that far. Novopangaea already moves Australia and Antarctica its own way, by up to about 1,600 km at the fork, and the globe shows that once Novopangaea is picked.",
  "The scenarios move ten rigid blocks of continent. Rigid blocks cannot crumple, so where continents collide the blocks overlap. The sketch crosses its pencil strokes there and draws both coasts; it does not hide the overlap or invent mountains for it.",
  "The land in the sketch is today's land, with today's coasts and borders, carried on the blocks. The scenarios say nothing about future shores, mountains or sea level. That is why the future is a pencil sketch with no relief, and why a place's history of land and sea stops at today. A lighter line marks where a block was cut from its neighbor.",
  "Open ocean rides none of the ten blocks, and neither does an island more than 300 km from a continent's edge: Hawaii, Iceland and New Zealand among them. The sketch leaves those out, and a pin there has no place in the future.",
  "A latitude ahead of today is where a scenario's authors put that ground. It is no surer than the scenario.",
  "Ahead of today the plates view draws the ridges and trenches the scenarios' authors sketched. Each sketch stands for a stretch of 25 or 50 million years and does not move with the continents, so a line can sit off the coast it belongs to until the next sketch takes over. The files do not say which side of a trench sinks, so these trenches have no teeth. There are no plates to tint and no faults.",
  "Only latitude is given as a number. Before about 180 million years ago, how far east or west a place sat is inferred.",
  "Before about 540 million years ago the evidence is sparse, and published models differ. The globe turns to flat tones there.",
  "Relief is stretched so that mountains and trenches show. At true scale the globe would look smooth.",
  "A place's history of land and sea comes from maps about 5 million years apart, with detail of about 100 km. It is sound for a region and uncertain for one town near an old shoreline, and it misses floodings shorter than the gap between maps. The maps reach back 540 million years.",
  "For about one place in ten, those maps reach back further than the plate model follows the place's ground. The line on such a place's record can then name a time, such as when it was last under the sea, at which its card says the ground did not exist yet. The two come from different models, and the site does not settle between them. A time like that is not a link.",
  "A place's own story is put together from fixed sentences and the place's own numbers, so it is no surer than they are: a latitude before 540 million years ago rests on sparse evidence, and a sea or an ice sheet on maps 5 million years apart. It tells the last sea and the last ice those maps show, not the first or the longest, and says how fast a place moved only for the last 180 million years. A place on young ground has too short a record for a story, and has none.",
  "Ice sheets are read by color from the painted maps of the PALEOMAP atlas, because the elevation maps hold no ice. They are the atlas author's estimate of where land ice lay. Mountain glaciers and small ice caps are left out, and an ice age shorter than the gap between maps can be missed or stretched.",
  "The atlas can also show ice earlier than the studies date it. Its map for 45 million years ago has ice on about a third of Antarctica, and its map for 40 million on most of it. Studies date the ice sheet that covered the continent to about 34 million years ago, with smaller ice before then.",
  "Floating sea ice is not counted. The North Pole today reads as deep ocean, because the ice there is a few meters of frozen sea over about 4 km of water. A place reads as ice only where an ice sheet rested on the ground.",
  "The strip under the timeline is read at the pin's exact spot, and the globe's picture is coarser, so right at an old shoreline the two can differ. Before 100 million years ago the maps' own plate model also puts places hundreds of kilometers from where this globe does; the picture rides on this globe's plates, so a pin stays on its own ground.",
  "The short note on each period was written for this site and checked against the page it links to. The note and the card on each scenario restate what its authors wrote, and the card links to it. None of these have yet been reviewed by a geoscientist.",
];

// Fills a list with every limit, then with where the site's own words come from: the named moments
// and the stories, each with the pages behind it.
export function fillLimits(list) {
  const doc = list.ownerDocument;
  const item = (...parts) => {
    const li = doc.createElement('li');
    li.append(...parts);
    return li;
  };
  const page = ([name, href]) => Object.assign(doc.createElement('a'), { href, textContent: name, target: '_blank', rel: 'noopener' });
  const cited = MOMENTS.filter((m) => m.more);
  const sourced = item('The lines under “Jump to a moment” were written for this site. Each was checked against what this globe draws at that age, and its date against a page: ');
  cited.forEach((m, i) => sourced.append(`${i === 0 ? '' : i === cited.length - 1 ? ' and ' : ', '}${m.name} (`, page(m.more), ')'));
  sourced.append('. None of these have yet been reviewed by a geoscientist.');
  const told = item(`The ${STORIES.length > 1 ? 'stories were' : `story “${STORIES[0].title}” was`} written for this site. Each step names the page its facts come from, and was checked against what this globe draws at that age. Not yet reviewed by a geoscientist.`);
  list.replaceChildren(...LIMITS.map((text) => item(text)), sourced, told);
}
