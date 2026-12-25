# Phase 4 report: the launch

Phase 4 began on 25 December 2026. Its gate is that every accuracy and performance check passes. It also carries the Must features no earlier phase built, and the launch itself. This report is written part by part, as each is built.

| Part | What | State |
| --- | --- | --- |
| 1 | A Share control, the globe's facing in the link, and named moments to jump to | Built |
| 2 | Two guided stories: "Pangaea breaks apart" and "How we know" | Not started |
| 3 | The methods page, the About page, the footer credit and the licenses line | Not started |
| 4 | The accuracy checks run on the final data and wired into the build; the speed, device, browser and access passes | Not started |
| 5 | Hosting: the site on Cloudflare, the data in R2 under a version number, first at a private address | Not started |
| 6 | Going public: the repo, the contact address, the domain, a trademark search | Not started |

Two gates from earlier phases are still open and need people: a newcomer on a real phone (Phase 1) and an outside reader of the future view (Phase 3). So does the expert read.

## Part 1: sharing, and named moments

### What was built

| Piece | What it does |
| --- | --- |
| The link keeps the globe's facing | The page address already kept the time, the scenario and the pin. It now also keeps which way the globe is turned and how far it is zoomed, as `v=longitude,latitude` in whole degrees, with the zoom added when it is not 1. A link opens facing the way it was shared, and does not swing round to its pin. Links from before still open as they did |
| Share | A link in the header. On a phone or tablet it opens the device's share sheet with the link and one sentence about the view. Elsewhere it copies the link and says "Link copied." If the browser refuses both, it says to copy the address, which keeps the view anyway |
| The words that go with a link | With a pin, the card's own sentence. With none, "The continents 250 million years ago." At today, the line under the site's name. Ahead of today every version ends "One of four published scenarios, not a forecast." |
| The time is a button | The time in words opens a sheet, "Jump to a moment". A small round mark beside its last word says it can be pressed |
| Ten named moments | Listed from just ahead of today back into the past: the fork, today, and eight moments from 34 to 900 million years ago. Each row is a name and one sentence that begins with its time |
| A jump | Time runs to the moment in 2.5 seconds, without resting at today, the fork or Pangaea on the way. With no pin the globe turns to where the moment happened. With a pin it keeps to the pin. On arriving, the moment's sentence shows for 8 seconds. At the fork the usual notice asks for a scenario instead |

![On a phone: the sheet of named moments, and the globe after a jump to the sea across North America](img/moments.webp)

### The moments, and what each rests on

Each sentence was checked two ways: its date against a page, and what it says against what this globe draws at that age.

| Moment | Age | Date from | What this globe draws there |
| --- | --- | --- | --- |
| Rodinia | 900 Ma | [Carnegie Science](https://carnegiescience.edu/news/one-supercontinents-different-others-its-rodinia): assembled 1.3 to 0.9 billion years ago, broken up about 0.75 | The cores of North America, northern Europe, the Amazon and Australia lie within 4,150 km of each other. India and the Congo stand apart, as the model has them |
| Gondwana | 500 Ma | [ConnectSci](https://connectsci.au/news/news-parent/10084/Gondwana-was-a-supercontinent-after-all): came together between 750 and 550 million years ago | Southern Africa, the Amazon, India, Australia and East Antarctica within 6,400 km of each other. West Africa at 70° south |
| Pangaea | 250 Ma | [National Park Service](https://www.nps.gov/subjects/fossils/supercontinent-pangea.htm): formed before the Triassic began, about 252 million years ago | Halifax 708 km from Casablanca. Today they are 4,884 km apart |
| The Atlantic opens | 170 Ma | [U.S. Geological Survey](https://pubs.usgs.gov/publication/70247426): spreading and opening of the Atlantic 195 to 170 million years ago | Halifax to Casablanca 914 km, up from 642 km at 200 Ma, with a strip of sea between North America and Africa |
| A sea across North America | 90 Ma | [National Park Service](https://www.nps.gov/subjects/fossils/cretaceous-dinosaurs.htm): a sea from the Gulf Coast to the Canadian Arctic between about 100 and 70 million years ago | San Antonio and Winnipeg both read as shallow sea |
| The dinosaurs' last day | 66 Ma | [Morgan and others, 2022](https://doi.org/10.1038/s43017-022-00283-y): the impact at Chicxulub, and the loss of three-quarters of all species | Nothing of the impact is drawn. The globe turns to where Yucatán was |
| India runs into Asia | 45 Ma | [U.S. Geological Survey](https://pubs.usgs.gov/gip/dynamic/himalaya.html): India and Eurasia collided 40 to 50 million years ago | Northern India 2,236 km from Lhasa, down from 4,538 km at 66 Ma. The maps join the two at 45 Ma; at 50 Ma a sea still lies between |
| Australia leaves Antarctica | 34 Ma | [University of Leicester](https://le.ac.uk/news/2021/november/antarctica-tectonics): the last land bridges broke about 34 million years ago, when the ice sheets formed | Hobart 963 km from the Antarctic coast, up from 453 km at 66 Ma. East Antarctica reads as ice |

The moment for India is set at 45 million years ago, not the 50 often quoted, because that is where this globe shows the two joined. The crust at India's northern edge has since been crushed into the Himalaya, so a globe that carries today's crust back shows India arriving a little late. The sentence about Antarctica says ice is spreading and makes no claim about why: whether the opening seaway or falling carbon dioxide did more is still argued.

### Device location stays out of links

A pin placed by "Use where I am now" was never written to the address. The globe's facing could have given it away instead: the globe turns to a pin, and a facing together with a time can be worked back to a place. So once the globe has turned to such a pin, its facing is left out of links, and it stays out after the pin is cleared or the globe is dragged. It returns only once the globe has come to rest somewhere else that was asked for by name: on a pin picked by name, or facing a named moment. A move that is taken hold of on the way does not count, so a half-finished turn cannot let it back in. The words that go with a shared link leave the pin's sentence out as well, and the notice says "Link copied. Your location is not in it."

### Checked

- 80 tests pass with the data bundle, five of them new. Four cover the moments list, the facing in links, and the words that go with a link. One reads the bundle and checks each moment's sentence against the plate model and the sea history, so a change of model or maps that made a sentence untrue of this globe would fail it. Twenty tests now read the bundle.
- In a headless browser at 390×844, 360×740 and 1280×800: a jump from today to each end of the list; from 900 million years ago through today to the fork; from 63 million years ahead in a scenario back to 66 million years ago; with a pin, to Pangaea and on past it to Gondwana; by keyboard; with reduced motion. Links with a facing open on it, with and without a pin. A link from before this change opens as before.
- With device location granted: after the first run the address was `#t=250`, with no pin and no facing. It stayed so after the pin was cleared and after a drag. Share copied the same address and said the location was not in it.
- A first view downloads 1,943,055 bytes of its 2,500,000.

### A change after a look at the preview

On a computer the moment's line lay across the two links at the foot of the globe. A notice now never covers those controls. With room to spare, every notice stands above them. On a small screen a passing notice lies low and the two links step aside until it has gone or is tapped away, which costs the globe less than raising the notice would. The globe itself does not move to make room: it would shift each time a notice came and went.

### Not checked

- A real phone's share sheet. Headless Chromium has none, so only the copy path ran.
- Safari, and the preview copy, where the page sits inside another and sharing may be refused.
- A geoscientist's reading of the eight sentences. The Sources sheet says so.
- Whether a visitor finds the mark beside the time without being told. That belongs with the newcomer test.
