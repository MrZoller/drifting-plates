# After launch

The site went live on 26 December 2026 with every Must built. The Shoulds the spec lists are built after launch, one at a time. This is the record of each: what was built, what was decided on the way, what was checked and what was not.

## Save the postcard as an image

27 December 2026. The spec's line: "Save the postcard as an image, from the same Share control that copies the link."

### What a visitor gets

**Share** now opens a sheet, "Share this view". It holds a postcard of the view and two buttons.

- **Copy link** copies the link to the view, as Share did before. On a phone or tablet it reads **Share link** and opens the device's own share sheet.
- **Save image** hands over the postcard. On a phone or tablet it goes to the device's share sheet, which is where saving to photos is. Elsewhere it is downloaded.

The postcard is 1200 by 630, the shape link previews use, saved at twice that as a JPEG of about 300 kB. It follows the postcard mocked up for the chosen design direction.

| | |
|---|---|
| The globe | The page's own globe, as it is drawn at that moment, whole, on the table with its shadow. With a pin it is turned to face the pin, and carries the pin, its trail and its tags. With no pin it faces the way the visitor has it. The plates view shows if it is on |
| The card | On paper, at the tilt of the page's tags: the site's name and mark, the place, the time, a sentence, and a strip |
| The strip | The place's own record of land and sea, with this moment marked. Where that record does not reach the moment, the last billion years by period, with the moment marked |

What the card says depends on the view:

| View | Title | Under it | Sentence |
|---|---|---|---|
| A pin in the past | The place | The time, in the pin's red | Where it sat, and what was there: "About 4° north of the equator, in the tropics. It was dry land." |
| A pin today | The place | "Today" | Where it is, and the line on its whole record of land and sea |
| A pin ahead of today | The place | The time | Where the scenario would put it, in the conditional, and what that scenario does |
| No pin, in the past | The time | The period, with its color | The period's note |
| No pin, ahead of today | The time | The scenario | What the scenario does |

### The rules it keeps

A postcard leaves the site and is read without it, so it carries the site's rules with it.

- **Nothing new is said.** Every sentence is one the site already says: the card's readout, the sea history's summary, a period's note, a scenario's note. The readout's sentence is shortened, since the postcard carries the place and time as its title, and the shortening is done by the readout's own templates.
- **A time ahead of today is a scenario.** Every such postcard says "One of four published scenarios, not a forecast." The sentence is in the conditional.
- **An old position says how it is known.** Older than 180 million years, a pinned place's postcard says its latitude is known from rock magnetism and the rest inferred. Older than 540 million years, every postcard says positions are inferred from sparse evidence.
- **Ground that did not exist yet** says so, and when it formed.
- **It is drawn on the visitor's device**, from what the page already shows. Nothing is fetched to make it and nothing is sent. The About page says so.
- **A pin placed by the device's location** stays out of the link, as before. The picture does show it, since a picture of a place cannot leave the place out. The sheet says both things before anything is saved.

### Decided on the way

- **Share takes two taps where it took one.** A link and a picture need a place to choose between them, and the chosen design had that sheet. The link button is the sheet's main button.
- **The postcard is of one moment.** Opening the sheet stops time if it is running, and nothing starts it under the sheet: the keys that move time do nothing there, and a run that was set up before the sheet opened is dropped. The slow turn of a globe nobody has touched yet holds still, and goes on when the sheet closes.
- **The postcard keeps up with the page.** It is made from a frame in which nothing is moving. Whenever the page asks for a new frame while the sheet is open, the postcard is made again from it, so a map, the outlines, a place's record or its name arriving late all reach the picture without each having to say so. One is drawn at a time, and one overtaken while it was being drawn is shown but cannot be saved: Save image comes back with the one that matches the page. A postcard of a pinned place faces the pin, so it does not wait for the camera to settle; with no pin it shows the globe as the visitor has it, and does.
- **With no pin the globe is not turned.** The postcard shows what the visitor is looking at. With a pin it faces the pin, since the pin is what the postcard is of.
- **One size of picture.** The link-preview shape serves messages and feeds. A tall one for phones' stories was not made.
- **The picture for each shared link is still one picture.** The spec has a preview made for each link as a separate Should. A link to the site still shows the site's one picture, whatever postcard was saved.

### What was checked

- **The words**: 13 tests in `site/tests/postcard.test.js`, for each kind of view, the caveats, the strip, file names and how long names break.
- **The picture**: a new pass, `passes/postcard.py`. For eight views it reads the saved picture back: full size, the card on its paper, a globe that is not blank, the pin in the picture where there is one, and every word inside the card. It checks that the page is left as it was, that Save image downloads the file the sheet showed, that Copy link copies the view's link, that a pin placed by location stays out of the link while the sheet says the picture shows it, that opening the sheet stops time and the arrow keys cannot move it from under the sheet, that a map arriving after the sheet opened reaches the postcard, that a run set to follow the camera does not start under the sheet, that an untouched globe holds still there, and that the sheet fits nine screens without scrolling, phones on their side included.
- **Access**: the sheet is audited with the others, at phone and computer sizes, with no violations. It closes on Escape and gives the focus back to Share. The picture has its words as its text alternative.
- **Engines**: the browser pass draws a postcard in WebKit, the engine under Safari, at full size with every word in place. Firefox has no WebGL on the machine the passes run on, so it draws no globe there and no postcard.
- **Speed**: a first visit is 2.18 MB, as before. The postcard's code is about 5 kB of it.
- **By eye**: sixteen postcards were looked at, one of them drawn by WebKit, across pins, no pin, today, the future, ice, the plates view, ground that did not exist, coordinates as a name, and long names.

### What was not

- **A phone's own share sheet.** A headless browser has none. That Save image reaches a phone's photos is for a person with a phone.
- **The device pass** was not rerun. The page's layout is unchanged while the sheet is closed, and the sheet's own fit is in the postcard pass.
- **Old browsers.** Type on a canvas takes letter spacing only in recent ones. Without it the title is set a little wider, and still fitted to the card.

### Found in review

- **The arrow keys still moved time under the sheet.** The page's keys for stepping through time stood down for the three older sheets by name, and the new one was not on the list. A press of an arrow with the Share sheet open changed the time behind it, and for a moment the link and the postcard were of different times. The keys now stand down for any open sheet, the pass presses them from each place the focus can be, and a test holds the rule so that a later sheet cannot be left out.
- **A run could start under the sheet.** Picking a place by name turns the globe to it and then sets time running into the past. Share pressed during the turn opened the sheet with nothing yet running to stop, and the run began behind it: Save image stayed off until the run ended, and the postcard was of a later time than the one shared. Time now does not start while the sheet is open. The pass picks a place, presses Share while the camera is on its way, and watches time for four seconds.
- **A map that arrived late did not reach the postcard.** The postcard was made again only when it saw something easing. With reduced motion a map of the age on screen arrives with no easing at all, so a postcard opened early kept today's surface carried back, for good. The postcard is now made again whenever the page asks for a frame, which every arrival does. The pass holds the maps back, opens the sheet, lets them through, and compares the postcard with one made afresh.
- **Found on the way: the idle turn.** A globe nobody has touched turns slowly, and it went on turning under the sheet while the postcard showed where it had been. It now holds still there. The link from such a page is still the bare address.

## A preview for each link

27 December 2026. The spec's line: "A preview image for each shared link, designed as a postcard from that place and time." What was built is narrower than that, for a reason given below.

### What a visitor gets

A link copied from Share, pasted into a chat or a feed, now shows a preview of its own.

- **The title** names the place and the time: "San Antonio, 90 million years ago". With no pin it is "The Earth 250 million years ago".
- **The picture** is the site's own link picture, with the globe of about that time in place of Pangaea, turned to the side of the Earth the place was on.
- **The line under the title** is the site's own line. For a time ahead of today it is "One of four published scenarios, not a forecast." and what the scenario does, and the picture says the first of those too. Older than 540 million years, it adds that positions are inferred from sparse evidence.

Every other link to the site still shows the one site picture.

### How it works

An app that shows a preview asks the host for the page and reads a few lines at its top. It never runs the page, and it never sees what follows a # sign, which is where the page keeps its place and time. So:

1. **Share hands over a different form of the link.** `driftingplates.com/at?t=90&p=…` says the same view as `driftingplates.com/#t=90&p=…`, with the view before the # sign, where the host can read it (`src/link.js`).
2. **The host answers it with the site's page**, with five lines at its top rewritten: the title, the sentence, the link's own address, the picture's address, and the picture's words (`host/worker.js`, `host/preview.js`).
3. **The page moves the view back behind the # sign** as its first act (`src/arrive.js`), and goes on as if it had been opened by the old form.

The host has no plate model. It reads the place's name and the time off the link, and picks a picture made ahead of time.

### The pictures

348 pictures, 18 MB together, in `site/public/previews/` (`mark/previews.py`):

| | Times | Pictures |
|---|---|---|
| Back from today | Every 20 million years to a billion: 51 | 204 |
| Ahead of today | Every 25 million years in each of the four scenarios, as far as each runs: 36 | 144 |

Each time is drawn from four sides, a quarter turn apart: the Pacific, the Americas, Africa and Europe, Asia and Australia. Each globe is the built site's own, opened by the same kind of link a visitor would use and photographed with everything around it hidden.

**Which side a place was on** is not something the host can work out. It is worked out ahead of time with the site's own model and code (`mark/sides.mjs`): today's globe is cut into cells 5 degrees on a side, the ground in the middle of each is followed to each of the 87 times, and the side nearest to where it was is written into a table the host carries (`host/previews.js`). Where the ground did not exist yet, or no block carries it in a scenario, the picture is the side the link's own view faces, or else the side most of the ground was on.

**A picture carries no place and no time in words.** Its globe is of a time up to 10 million years from the link's own, and of a place only as near as a quarter turn. The link's title says the place and the time exactly, and the picture's own description says "about".

### Decided on the way

- **The host is told the place and time, for links from Share only.** There is no other way: nothing but the host can answer an app that asks for a preview. The page's own address is unchanged and still keeps the view after the # sign, where a browser sends it to no one. The About page says what the exception is. Chris's decision, 27 December 2026.
- **Not the postcard itself.** The postcard needs the globe drawn, and the host cannot draw it: Cloudflare's hosted browsers [draw WebGL only in an experimental pool](https://developers.cloudflare.com/browser-run/features/lab/) that Cloudflare says is not for production. Having the visitor's browser upload its postcard was not considered further: it would mean the site accepting pictures from anyone and showing them under its own name. Chris's decision, 27 December 2026: the words, and the globe of that era.
- **The page counter is not told.** It reads the page's address when it reports, and by then the view is behind the # sign. The address the page arrived at is still in the browser's own timing record, which the counter's script could read and today does not. The host pass and the rehearsal open a link from Share and read every report for any piece of it, so a change on Cloudflare's side would be noticed.
- **A name in a link is whatever the link says.** Anyone can write a link, and its name is shown under this site's address. It is kept to 60 characters and one line, and dropped if it reads as an address of its own; the place is then named by its coordinates. The page itself has always shown a link's name as given.
- **Nothing is kept.** The host's answer to a link from Share is never kept by a browser or by Cloudflare's cache, and the script writes nothing down. The pictures are kept for good, since their folder is named after their contents.
- **A picture that is gone gets the site's one picture.** A new set of pictures has new addresses. An app that kept an old address is given the site picture, not nothing.

### What was checked

- **The words, the picture choice and the host's answer**: 15 tests in `site/tests/preview.test.js`. They run the host's own code as it runs on the host. One follows seven places through time with the site's model and compares where they were with the table. One holds that all 348 pictures are there and are the size a preview asks for.
- **On Cloudflare's local server**: the host pass asks for four links the way an app would, and checks the lines at the top of the answer, the picture each points at, that the answer is never kept, and that the security headers are on it.
- **In a browser**: a link from Share opens its place and time, and the address then holds them only after the # sign.
- **The page counter**: rehearsed with Cloudflare's own script. A page opened by a link from Share is reported as the front page, and no report holds any piece of the place, the time or the path the link arrived at.
- **Share**: the postcard pass copies the link, opens what was copied, and finds the same place, time and address.

### What was not

- **Real apps.** That Messages, Slack and the rest show the preview as intended is for a person to try with a real link.
- **Every one of the 348 pictures by eye.** A sample was looked at.

### Live

Merged and deployed on 27 December 2026. The host pass was then run against driftingplates.com and all twelve of its checks pass (`passes/results/host.json`).

- **Links from Share**: the four links are answered with their own titles and pictures, each picture is there, and no answer is kept.
- **The page counter, on the site's own domain**: 10 reports, all read. A page opened by a link from Share was reported as the front page, as it opened and as it was left. No report holds any piece of the place or the time, or the path the link arrived at.
- **On Cloudflare's own build of the branch**, before the merge: the same link asked for under the names six apps' preview fetchers give (Facebook, X, Slack, Messages, Discord, WhatsApp) got the same title and picture each time. That is the host's answer to them, not how each app then shows it.

## Speed and distance for a pin

27 December 2026. The spec's line: "Speed and total distance traveled."

### What a visitor gets

With a place pinned, the card has one more line, under the sentence about land and sea.

- **At today**: "It is moving about 1 cm a year over the mantle. It has traveled about 6,500 km in 180 million years." On younger ground the second sentence says so: "It has traveled about 4,900 km since its ground formed, 83 million years ago." That is Honolulu.
- **At a time in the past**: the speed then, and no distance. "It was then moving about 6 cm a year over the mantle." That is San Antonio, 90 million years ago. As first built this also gave the distance since; "Found after launch", below, says why it no longer does.
- **Nothing** ahead of today, before 180 million years ago, where the place's ground did not yet exist, or in the plates view.

Some of what the site's data gives for today: Sydney 7 cm a year, Honolulu 7, Mumbai 5, London 2, San Antonio 1. Sixty million years ago, on India's run north, Mumbai was doing 13.

### Why the trail's own length would not do

The first thing tried was the plain one: measure along the trail the globe draws. The speeds came out wrong in a way a visitor could check.

| Place | Along the trail | Against the mantle | With no net rotation |
| --- | --- | --- | --- |
| San Antonio | 5.5 | 0.8 | 1.3 |
| London | 5.3 | 1.9 | 2.3 |
| Cape Town | 5.8 | 2.5 | 2.9 |
| Sydney | 2.7 | 6.5 | 5.6 |
| Honolulu | 9.3 | 7.1 | 6.9 |
| Mumbai | 5.7 | 4.9 | 5.3 |

Centimeters a year, averaged over the last 10 million years. The last two columns are from two of the rotation files published with Müller and others, 2022: its mantle frame and its frame with no net rotation.

Geoscience Australia gives Australia's plate [about seven centimeters a year](https://www.ga.gov.au/news/news-archive/australia-officially-moves-1.8-metres-northeast). The trail gives Sydney under three.

The globe is drawn in a paleomagnetic frame: positions against the Earth's spin axis, which is what a latitude means. Against that axis the whole Earth also turns as one piece: 5° in the last 10 million years, 16° in 100 million and 21° in 180 million. That turn is in every trail. It is why the plates view's streaks already carry a caution, and it is no way to state a speed.

The choice of what to measure against was put to Chris, with these numbers: the deep mantle, no net rotation, or the trail with a caveat. He chose the mantle.

### How it works

- **A second frame, as one small table.** [Müller and others, 2022](https://doi.org/10.5194/se-13-1127-2022) published a mantle frame for the plate motions the globe's model shares. `pipeline/frame.py` compares the two models plate by plate at every million years back to 200 million. For all 480 plates they share, the globe's frame and the mantle frame differ by one rotation at each moment, the same for every plate to within 0.0002 km. So 201 rotations turn any position on the globe into the mantle frame: `frame.json`, 14 KB. Between whole ages the site blends two neighbors, and the build checks that blend against the model at quarter and half ages: the worst is 0.05 km. The build fails if either figure passes 1 km. The 17 plates that only the globe's model has are turned by the same rotation.
- **The path.** `site/src/travel.js` places the pin every half a million years, turned into the mantle frame, and adds up the steps. A speed is the distance over the 5 million years around the moment, or over the last 2.5 million at today, so one change of course in the model does not make it jump.
- **Fetched with the first pin.** The table is no part of the first visit.
- **The sentences** are fixed forms in `site/src/readout.js`. A speed is rounded to a whole centimeter, and under half a centimeter is "less than 1 cm a year". A distance is rounded to the nearest 10 km under 1,000 km and to the nearest 100 km above; under 10 km it is "less than 10 km".

### The rules it keeps

- **Numbers only for the last 180 million years.** That is where the sea floor's record ends and the timeline's line stops being solid. Before it, how far east or west a place sat is inferred, and a distance would mostly measure the inference.
- **None ahead of today.** The scenarios give positions and nothing to measure them against.
- **None in the plates view.** Its streaks are drawn against the spin axis like the rest of the globe, and a speed against the mantle beside them would put two yardsticks in one picture.
- **The first sentence always names the yardstick**, because a short screen shows it alone.
- **The card shows as much as it has room for.** Both sentences, the speed alone, or neither. The page measures it: the most that fits without the card running past its box, where its buttons would be out of sight, or the page running past the screen. It is fitted again whenever the card's words, its buttons or its box change.
- **A guard against a lurch.** Where a model had a plate move faster than 20 cm a year, the card would give the distance and leave the speed out. This model never does: on a grid of every 5°, at every million years, the fastest of 292,649 place-moments is 17.6 cm a year, on the Indian plate 67 million years ago.

### Decided on the way

- **"Over the mantle"**, not "relative to the deep mantle reference frame". It is three words, it says there is a yardstick, and the methods page says which.
- **The total at today is over 180 million years, or the ground's whole age if it is younger.**
- **The today sentence was shortened** from "In the last 180 million years it has traveled about 6,500 km." On a 390 px phone that took a third line, and the globe went from 259 px to 198 px. As built it takes two, and the globe is 217 px.
- **Listed in Sources as its own layer**, "Speed and distance", credited to Müller and others, so the credit sits beside the thing it is for. The methods page has a section on it and the list of things to keep in mind has an entry.

### What was checked

- **The table, when it is built.** `pipeline/frame.py` compares 76,937 plate-moments over the 480 plates the two models share. The worst difference between two plates' turns is 0.0002 km, and the worst blend between whole ages is 0.05 km. The limit for both is 1 km (`pipeline/results/frame.json`).
- **The travel test, a fifth accuracy check in the build.** pyGPlates measures the same places' paths in the mantle-frame model itself, with no use of the table, and the site's own code must agree. 452 of the build's 500 test places are compared. The rest sit on plates only the globe's model has, on ground under 10 million years old, or so near a plate's edge that the site's outlines put them on the neighbor. Of 2,416 distances the worst is 2.3 km out, where the limit is 10 km or half a percent. Of 1,635 speeds the worst is 0.03 cm a year out, where the limit is 0.1 (`pipeline/results/accuracy.json`).
- **Tests.** 11 in `site/tests/travel.test.js`: the table's blend; the measuring, on a made-up plate whose path is known; where the numbers stop; each sentence and its rounding; six places from the site's own data; the card's markup and the screen rules; the credit in Sources. They also hold the methods page's examples to the data.
- **Against a measured speed, loosely.** The card gives Sydney about 7 cm a year, and Geoscience Australia gives Australia's plate about seven from satellite positioning. Satellites do not measure against the mantle, so this shows the size is right and no more.
- **Every screen.** The device pass now waits for the line, records what each view shows of it, and fails a view if the line shows while the card or the page runs over, or if the page chose less than would have fitted. 612 views on 38 screens, with every story walked on phones: all fit, on the final build. At today, 25 of the 38 screens show both sentences, 6 the speed alone and 7 neither. Ninety million years back, 32 show both, 1 the speed and 5 neither. The pass has a view for the longest line there is, young ground at today, and two more phone sizes. Beside it, 99 page sizes were measured at four moments each, among them every 10 or 20 px of height from 640 to 844 at six phone widths: the line never shows with the card or the page run over.
- **While time runs.** From today back to 250 million years, sampled about 60 times on four screens: the card never ran over. On a 390 by 664 page, an iPhone's in its browser, both sentences show all the way to 180 million years.
- **The other passes.** Speed: the first visit is the size it was, 2.18 MB against a budget of 2.5, because the table is fetched with the first pin. Access, browsers, taps and the postcard all pass.
- **On the host.** The host pass on Cloudflare's local server, with the new data folder (`passes/results/host.json`). Then on Cloudflare's own build of the branch: every check that applies there passes, the table arrives marked to be kept for a year like the rest of the data, and the card reads right in three views opened there. That run's record is not kept, because it holds the build's address.

### What was not

- **A geoscientist's read** of the choice of frame, of "over the mantle" as the words for it, and of stopping at 180 million years.
- **A real phone.** The screens are a headless browser's.
- **Speeds against a set of measured ones.** One published figure was compared, loosely. A table of satellite speeds, turned into the same frame, would be a real check.
- **A question for the reviewer, found on the way.** In the last 10 million years the globe's frame and the mantle frame already differ by 5°. London 10 million years ago is at 46.7° north on the globe and 51.2° north in the mantle frame. The globe's latitude is the one the paleomagnetic model gives, which is the design. Whether so large a turn so recently is right is not something this build can judge.

### Found after launch: two yardsticks side by side

Found the evening it went live, by an agent of Chris's reading a screenshot. London, 77 million years ago, read:

> It has since moved 10° north. It was moving about 3 cm a year over the mantle. It has traveled about 880 km since.

Ten degrees of latitude is 1,110 km. A place cannot move 1,110 km north and travel 880 km.

Nothing was miscounted. Traced through the site's own code:

| London, 77 million years ago | On the globe, against the spin axis | Over the mantle |
| --- | --- | --- |
| Where it was | 41.5° north | 47.0° north |
| Change in latitude since | 10° = 1,110 km | 4.5° = 500 km |
| Path traveled since | 1,890 km | 877 km |

The card's latitude is the globe's, and its distance was the mantle's. Each is right by its own yardstick, and they differ by the turn of the whole Earth that separates the two frames. Set side by side they read as a mistake. It was not a rare case: on a grid of every 5° of the globe, at every million years, the distance was the smaller of the two in 32% of 290,171 places and times.

The speed had a smaller fault of its own. Three centimeters a year was the speed at that time, an average over the 5 million years around it (2.6). The average since is 1.1. "It was moving" did not say which.

What changed:

- **In the past the card gives the speed then, and no distance**: "It was then moving about 3 cm a year over the mantle." A speed at one moment cannot be set against a change over all the time since.
- **At today it gives the speed now and the whole distance**, as before. The card says nothing of a change in latitude there.
- **The methods page and the list of things to keep in mind say why.**

What was turned down: giving the shift of the place's position on the globe in kilometers, beside a speed over the mantle. That is the same two yardsticks the other way round. For London in the last 10 million years it would set a shift of 530 km beside 2 cm a year, which is 200 km.

The one way to a single yardstick for everything is to take speed and distance from the globe's own coordinates, which brings back the speeds that were turned down at the start: Sydney under 3 cm a year. That choice is Chris's.

The lesson for the record: the first build checked every number against pyGPlates and never read the card as a visitor does, one sentence after another.

Tests: London at 77 million years, number by number; and for eight places at every million years, that no moment in the past gives a distance.

The device pass on the fixed build: 612 views on 38 screens, all fit, and no screen is worse than before. The past views now show the speed on 32 of the 38 screens and nothing on 6.

### A stray entry that came in with that fix

Found the evening it merged, when the next branch lost its installed packages. Pull request 41 was written in a second checkout that borrowed the first one's packages through a link, `site/node_modules`. The ignore rule read `node_modules/`, which matches a folder and not a link to one, so the link was committed with the rest: a path to a folder on the machine it was written on.

It broke nothing. Installing the packages replaces it, so the tests, Cloudflare's build and the live site were all as they should be. It held nothing private. It had no business in the repository.

What changed:

- **The link is gone from the repository.**
- **The ignore rule has no slash after it**, so a link by that name is ignored as the folder is.
- **A test fails if the repository ever holds a link**, or another repository inside it: `site/tests/repository.test.js`. Put back, the link fails it.

The lesson for the record: look at what is about to be committed, file by file, and not only at what was meant to be.

### Found after the first push

Chris found it, on his phone: the distance never showed. The first version dropped the second sentence below a fixed height, 820 px where the card sits under the globe. That height came from screen sizes, and a phone's browser leaves the page about 660 px.

A finer grid then showed that no fixed height holds. The room left for the card does not shrink evenly with the screen: it jumps where the page's layout changes step, at 700, 740 and 780 px under the globe and at 520 and 800 px beside it. A page 360 by 680 had room for both sentences at today, and one 360 by 740 did not. The version first pushed also let the card run 5 px over on a 360 by 650 page, a size the pass did not have.

So the page measures instead. One more fault turned up on the way: the fit was first made before the card's buttons were set, and a run from today lost the line at its first step. It is now made last.

The review then found one more: a window made taller kept the shorter line. Beside the globe the card is only as tall as its words, so its box does not change when the window grows, and nothing asked for a new fit. The line is now fitted again when the window or the globe's share of it changes. The device pass has a check for it, on a computer-sized and a phone-sized screen, each made larger and smaller again; it fails on the build before the fix.

### A change to another pass

The postcard pass read the file to be saved as soon as a postcard showed. A postcard the page has overtaken stays on show, with nothing to save, until the next lands, and one of today's runs caught that moment and stopped. The pass now waits for Save image to be ready, as a person has to. Nothing in the site changed.

## Motion, where a device asks for less

27 December 2026. Not in the spec: Chris found it on his work computer, where "none of the animations happen. It just jumps immediately to the end state."

### What was happening

The site was doing what it was built to do. A device can ask websites for less motion, and the page then cuts where it would have moved: a run with a named end, a camera move, a story's step. The globe does not turn by itself. On Windows the setting is "Animation effects", and a work computer often has it off for everyone. The visitor then gets a lesser site and no word of why.

Chris chose, of two options, a switch on the page over leaving it alone.

### What a visitor gets

Where the device asks for less motion, and only there, a control sits in the top right corner of the globe's stage.

- **"Motion: off"**, and on a wide screen **"Motion: off, as your device asks"**. Nothing else changes: the page still cuts, as the device asked.
- Pressed, it reads **"Motion: on"**. Runs take their time, the camera moves, and the globe turns by itself again. Pressed once more, it is off again.
- A device that asks for nothing never sees it.
- The About page says what it is, under "If something looks wrong", where a visitor who thinks the site is broken would look.

### The rules it keeps

- **The device's setting is the default, every visit.** The visitor's choice lasts for the visit. It is kept in the page's memory and nowhere in the browser, because the About page says the site stores nothing there. The cost is one press at each visit. Remembering the choice would mean changing that promise, which is Chris's call.
- **Only the visitor turns motion on.** Nothing does it for them, and no link can carry the choice to someone else's device.
- **It takes no room.** The control sits over a corner of the stage, clear of the other controls, so no view on any screen is a pixel taller for it.
- **One question, asked in one place.** Every cut the page makes asks `lessMotion.still` (`site/src/motion.js`). The three style rules that stop for the device's setting stand down under `html.motion-on`.

### Found while building

- **A change of the device's setting, with the page open, never reached the control.** The page asked the browser for the setting at every frame. In Chromium, a page that asks between a change and the browser's own telling of it is then never told. The globe followed the device and the control did not appear. Now one function reads the setting and tells the page of a change, whoever finds it first: the browser's event or the page's next frame.
- **The control sat 2 px under the period's name on a phone.** It is 6 px lower, 8 px clear.
- **Its reason ran into the North Pole's label on a phone held on its side.** The words "as your device asks" now show only on screens 1024 px wide or more.

### Found in review

- **Motion turned off with a run under way did not stop it.** The control read "Motion: off" while time ran on to the run's end, because the cut was only made when a run began. A run with a named end is now cut to that end the moment motion is turned off. The pass turns motion off 0.7 seconds into a run and looks: it fails on the build before the fix.

### What was checked

- **Tests.** 8 in `site/tests/motion.test.js`: the device asks and the visitor chooses; a change found by the page's own frame and told once; the words; nothing kept in the browser; one place that asks; the markup, the styles and the About page's line. 191 site tests in all.
- **A new pass, `passes/motion.py`**, which watches a running page. Where the device asks: the globe by itself holds one facing, and a run with a named end shows one age, there at once. With motion on: ten facings in 1.2 seconds, and seven ages in 0.7 seconds of the same run. Off again: one and one. Where the device asks for nothing: no control, and everything moves. The setting changed with the page open: the control comes and goes. Nothing in the browser's storage, and a page opened again starts from what the device asks. The control takes no height on a phone, a phone with a place pinned, a phone on its side and a computer, and is 8 px or more from any other control.
- **In WebKit**, the engine under Safari: a cut, then a run of nine ages with motion on. Firefox cannot draw the globe on this machine; it shows the still picture, and no control.
- **The other passes, on this build.** Access: the audit of 31 views finds nothing, and the keyboard reaches the new control; that pass runs as a device that asks for less motion, so the control is on show in every view it audits. Speed, browsers, taps and the postcard pass. The device pass was run on six screens, from 320 by 568 to 1280 by 720, and every number matches the kept record: the control sits over the stage and moves nothing.

### What was not

- **A real work computer.** The pass flips a test's switch. On Chris's own machine the setting comes from Windows, and he is the one who can try it.
- **Firefox with a globe.** This machine cannot give Firefox the graphics it needs.
- **The device pass in full.** Six of its 38 screens were measured again, for the reason given above.

## Back to today, with no place pinned

27 December 2026. Chris found it: "if you remove a pin there's no easy way to get back to 'today' without manually sliding to the right spot."

### What was there

A pinned place's card has a "Back to today" button. With no pin the card asks for a place and has no such button. The ways back were the play button, which runs there at its own pace; the list of named moments, two presses away; and the timeline's handle.

### What a visitor gets

Wherever time is not today and no place is pinned, a link beside the time: **"Back to today"**. It does what the card's button does: a run of two and a half seconds from either side of today, or a cut where the device asks for less motion.

- **On a phone** it sits over the period's name, beside the first line of the time, where the header has room to spare.
- **On a computer** it sits at the end of the period's line, over the card's right edge.
- **On a phone held on its side** the time has no room beside it, so the link sits on the globe's stage, under "Plates view".
- **Nothing else moves.** It is placed over the layout, not in it.
- **It stands down** at today, when a place is pinned and during a story, each of which has its own way.

### How

Two buttons in the page, of which a layout shows one, and a few rules of style, all of them their own. Nothing decides when one shows but states the page already keeps: `time-moved` on the app, and the "Pick a place" face of the card.

### Decided on the way

- **Beside the time, not in the card.** In the card it would cost the globe a line on every phone. Under the timeline there is no room on a phone, and the corners of the globe's stage are taken.
- **Not shown where the card already has the button.** One control for one thing at a time.
- **Over the layout, not in it.** The first version put the link in the flow of the header, over the period's name. The device pass then found the card running 2 px to 24 px further over on phones held on their side, and 5 px over on a tablet, in views that had nothing to do with it: the header's own boxes had changed shape. The link now sits over the layout, and the styles of everything else are as they were.
- **A twin on the stage for a phone held on its side.** There the time and the period share one line 25 px tall, with nothing free beside it. So the page holds two buttons, and the styles show one of them.
- **On a computer, centered on the period's name and clear of the time.** The name's box reaches 2 px into the time's. A link level with the name's box sat on those 2 px of the time's too, so it is 28 px tall there and starts 2 px lower. The two read as one line.

### What was checked

- **Tests.** 6 in `site/tests/today.test.js`: the markup and its order, the two states it reads, the press, its placement in each layout, and the record below.
- **The device pass, a new check on nine screens**, from 320 by 568 to 1440 by 900, with two phones on their side: one link is there in the past and ahead of today with no pin, never two, and none at today, with a place pinned or in a story. The globe is the same height with it and without. It is 24 px tall or more and under no other control. Pressed from 300 million years ago, time is at today.
- **With the motion control on the page.** That check runs as a device that asks for less motion, so "Motion: off" is on the stage as well, and the nearest control is measured with it there.
- **Every pass, on the final build.** The device pass: 612 views on 38 screens, all fit, and its record is the same as before on every screen; the new check is the one thing added. The speed, access, other-engines, taps, postcard and motion passes all passed.
- **By eye**, on a phone, a phone held on its side and a computer, with the motion control showing.

### What was not

- **A real phone.** The measurements come from a test browser set to each screen's size.

## Pick one for me

28 December 2026. Chris asked: "what do you think about an option to spin the globe to a random city and possibly a random time?" This is the first half. It was not in the spec, and is added to it.

### What a visitor gets

On the card that asks for a place, across from "City, town or country": **"Pick one for me"**. One press pins a city and the globe turns to it. The card then says what it says of any pinned place, and offers "Into the past".

- **No run sets off.** A place typed in at today sets off the first run back. Here the visitor asked for a place, not yet for its past, and may well press again.
- **Time stays where it is.** Pressed in the past, or ahead of today in a scenario, the place is pinned at that time.
- **The next one is somewhere else.** Never a place already drawn that visit, never from the same part of the world twice in a row, never on the same plate twice in a row.
- **It is drawn on the device.** Nothing is asked of the site. What was drawn is held in the page's memory so as not to draw it twice, and is gone when the page is.
- **A screen reader is told the whole name**, "Picked for you: Perth, Western Australia, Australia", since the visitor did not choose it, and focus goes to the card.

A random time is not built. Nearly half the timeline is older than the sea history reaches, and a moment drawn at random is most often one where nothing was happening to the place. The better second half is a jump to a moment from the place's own history, such as the last time it was under the sea, for any pin and not only a drawn one. It is not built or decided.

### Which places

About 840 of the 34,304 in the list: the ones whose name means something to most people.

The first rule tried was size: any place of 300,000 people or more. Its first draws included Brooklyn, a district of Istanbul, a district of Lagos, and Chak Jhumra. GeoNames lists boroughs and districts as places with their own populations, and gives some places the population of the city beside them: New South Memphis is given more people than Memphis, and Port-Vladimir more than Murmansk, the chief city of its region. Taking only the largest place of each state or province did not cure it. A wrong figure is a large one, so those were the places it kept.

What GeoNames curates by hand is a place's standing, so the pipeline now marks the places by that (`pipeline/places.py`):

- **A country's capital**, or the seat of its government, of 100,000 people or more: 166.
- **The seat of a state or province** of 300,000 or more: 658.
- **The largest place of its state or province**, of two million or more, unless GeoNames calls it a section of another place: 16. These are the great cities that are no one's capital, New York, Lagos and Ho Chi Minh City among them.

A row of the first place file ends in 1 for a capital, as before, and now in 2 for any other place that may be drawn. The file grew by 1.4 kB. Every one of the 840 has ground to pin.

### How the draw is spread

Of the places of 300,000 or more, more than one in four is in China or India. So the draw is of a part of the world first, and then of a city in it.

- **A part of the world** is a box 30 degrees on a side. The 840 places fall in 35 of them.
- **A box with more places is drawn more often, by the square root of how many.** A box with a hundred is drawn ten times as often as a box with one, not a hundred times.
- **Inside a box, a city is drawn in proportion to its people**, and a capital as if it had two million, so the names most people know come up most.

Worked out, not sampled: no country takes one draw in ten. China has 8.4%, the United States 5.1%, Brazil 4.1%, India 3.1%. A quarter of draws land south of the equator and a quarter in the Americas. The likeliest single place is Mexico City, at 1.3%, then Lagos, Kinshasa, Shanghai, New York and Lahore. Half of all draws come from the 109 likeliest places, and 167 countries can come up. About one draw in nine lands on ground less than 200 million years old, and the card says how old.

### Where the link sits

The first version put it in the card's last line: "Use where I am now, pick one for me, or tap the globe." That sentence is 347 px wide, and the card has between 250 px and 338 px for it on all but the largest phones, so it took a second line, 20 px. The device pass passed it, and it was still worse than before. On a phone held on its side the card on arrival ran 44 px over where it had run 25. On an upright phone the card on arrival was 19 px taller on a page that is one screen, and that room comes from the globe, the first thing a visitor sees.

So it sits on the label's own row, which had the room. Nothing on the page moved: measured on six screens at today and in the past, every box of the card and the globe is where it was.

- **The row is no taller than the label alone.** The link is 24 px tall in it, 4 px over each edge of the row.
- **"Show me a story" is 40 px tall, where it was 44**, as "Remove pin" and "Leave story" are on the card's other faces. With the line under the heading hidden, which on a shorter phone is whenever time has moved, and always on a phone held on its side, the two links are one above the other, and 24 px is all there is between a 40 px link and the box below. They meet and do not overlap.
- **24 px is small.** It is the least the accessibility guidelines allow for a target, and it is a line of text, not a button. The design record said every touch target is at least 40 px, which had not been true of the links on the globe's stage or under the timeline, at 32 px, for some time. It now gives each its size.

### Found on the way

- **The picture test hid the stage's buttons by name, and two were not on its list.** The motion control and the sideways "Back to today" were added on 27 December. The data build had not run since, so nothing had noticed that the picture of today now had "Motion: off" in its corner: those pictures are taken as a device that asks for less motion. The test now hides every button on the stage. Against the pictures kept from before, all 12 are unchanged.
- **A label that said the country twice.** "Saint-Denis, Reunion, Reunion", and "Taipei, Taiwan, Taiwan": 29 of the larger places have a region named as their country. The label now says it once, in search as well.

### Found after the first push

By the automatic review. Each round of the draw tried twelve places and then gave up a wish. Twelve in a row on the plate of the draw before, and it went on to allow that plate, though places on other plates were still there to find. With the real list that is a long shot. The promise is "never", so a round now ends only when every place it allows has been tried. A test holds thirteen places on one plate and one on another, with dice that always land on the first: it failed before the change.

### Decided on the way

- **By standing, not by size**, as above.
- **Only on the card that asks for a place.** A second draw is two presses: "Remove pin", then "Pick one for me". One press from the pinned card would be better, and that card has no room to spare on the smallest phones. It is a follow-up with its own pass.
- **Nothing kept.** The page's promise is that it stores nothing in the browser, so what was drawn is not remembered between visits.
- **Wuzhong and Weifang stay.** Both are real cities with a prefecture's population to their name. The figure makes them likelier than they should be; it does not make them the wrong kind of place.

### What was checked

- **Tests.** 214 in all. 13 are new, in `site/tests/draw.test.js`: which places can be drawn and which cannot, that each has ground to pin, the chances worked out and then matched by 40,000 draws with fixed dice, a visit that draws all 840 with no repeat and no two in a row from one part of the world or one plate, short and empty lists, the page's wiring, the words on the methods page, and the record below.
- **The data build's accuracy checks**, on the rebuilt bundle: all passed, and the picture test found all 12 pictures unchanged.
- **A new pass, `passes/draw.py`**, which presses the link on a running page. On a phone and a computer a press pins a place fit to draw, shows one age and no run, turns the globe to face it, tells a screen reader its whole name, and puts focus on the card; the address then carries the pin and opens on the same place. Fourteen presses in a row gave fourteen places, no two in a row from one part of the world or one plate, and left the browser's storage empty. Pressed 300 million years ago and 100 million years ahead, time stayed where it was. Where the device asks for less motion the globe faced the place within a quarter of a second. By keyboard, the link comes after the heading's and before the box, and Enter presses it. With the list out of reach, the card says so and pins nothing. On nine screens the link is 24 px tall, in the card, on no other control and 36 px or more from the label.
- **Every pass, on the final build.** The device pass: 612 views on 38 screens, all fit. Its record is the same as before on every screen. The one number that moved is in the check added on 27 December: on 900 by 600 "Back to today" is 22 px from "Show me a story", where it was 20, because that link is 2 px shorter at each end. Speed (a first visit is 2.18 MB, as before), access (31 views, none with a violation), taps, postcard, motion and the other engines all passed.
- **Run again in full after the review's fix**, and every pass passed in one run.
- **Two passes needed a second run the first time, for reasons that were not the page's.** WebKit would not open a page at all: on the machine these passes ran on that day, the software renderer under it stopped on an instruction the processor did not have. Told to use fewer of the processor's features (`GALLIUM_OVERRIDE_CPU_CAPS=avx`), it drew the globe, and the browser and motion passes passed. And the postcard pass read the file to be saved at a moment when the postcard was being drawn again and there was none. That was a race in the pass. It now waits for the file as a person would, and then passed three times running.
- **The host pass on this machine**, against Cloudflare's local server: passed, with the data in its new folder.
- **The live site, once merged.** "Pick one for me" pressed on driftingplates.com at three sizes, and the host pass against driftingplates.com: every check passed, the page counter's included, with the data in its new folder. The record in `passes/results/host.json` is of that run. It is also the first record of the live site since the bundle of 27 December.
- **By eye**, on a phone, a phone held on its side and a computer.

### What was not

- **Whether a drawn name means something to the person looking at it.** The rule is a stand-in for that.
- **GeoNames' standing for each of the 840.** Ten that size alone let through are tested as left out. The rest are taken as GeoNames has them.
- **A real phone.**

## The moments a place's card names

28 December 2026. The second half of the idea behind "Pick one for me": not a random time, but a moment from the place's own past. Chris chose where it lives: links in the card's own text.

### What a visitor gets

At today, the note under a pinned place's sentence already said when the place was last under the sea and whether an ice sheet ever covered it. The words that name those moments are now links:

> Under the sea for about 40 million of the last 540 million years, and near the shoreline for about 140 million more. It was last under the sea **about 15 million years ago**. **An ice sheet covered it** for about 20 million of those years.

- **Pressed, time runs there** in two and a half seconds, as it does to a named moment, and cuts where the device asks for less motion. The globe keeps to the pin.
- **The card then says what the link said**, of that time: "445 million years ago, Lagos sat about 61° south of the equator. It lay under an ice sheet."
- **It works for any pin**, however it was placed: by name, by a tap, by "Pick one for me", from a link.
- **A link is a link.** Its address is that moment as a view of the page, so a new tab opened from it, or its address copied, shows it. A pin placed by device location is left out of that address, as it is left out of every other.

### Where each link goes

To the map that last shows the place so: the last of the maps, about 5 million years apart, on which it is under the sea, or under an ice sheet. That is the time the note's own sentence names for the sea, and a time at which the card can say it of the place.

Of the 840 places "Pick one for me" draws from, 748 have at least one link, and 275 have both. 661 can be followed to their last time under the sea, 362 to an ice sheet. Fifty name no such moment: dry land all along, never clearly under the sea, or under water today.

### A moment the ground does not reach

The maps of land and sea and the plate model are two sources. For about one place in ten, the maps reach back further than the model follows the place's ground: Mexico City's note says it was last under the sea about 350 million years ago, and its ground, in the model, is 250 million years old. At 350 million years ago its card says "This ground did not exist yet."

That was already so, for anyone who moved the timeline there. A link would have led straight to it. So a moment older than the pin's own ground stays plain words: 103 of the 1,126 moments those 840 notes name. The list of things to keep in mind now says this, on the methods page and in the Sources sheet.

### How

The line and the moments it names come from one function, so the words in a link cannot drift from the words in the line. The page lays the line out as text, a link, text, a link, text: the same letters in the same order, in the same face and weight. A link, unlike a button, wraps with its sentence.

### Decided on the way

- **Links in the card's text**, of three ways offered: these, a section in the sheet of named moments, or one button on the card named for the most unusual moment. The button would have taken a second row on a phone, about 50 px from the globe.
- **No "most surprising" moment is chosen.** The card offers the moments its own sentence states, and the visitor picks. Which is the more surprising is not something the data says.
- **The last time, not the longest or the oldest.** It is the time the sentence about the sea already names, and the nearest and best known of them.
- **Nothing for the latitude it once had.** Lagos sat near the South Pole 425 million years ago, and no sentence on the card says so. That belongs to the place story the spec lists, not to a link with no words to hang on.
- **The time a place's ground formed is not a link.** The card rounds that age to the nearest million years, and the nearest can be a million years before the ground exists.

### What was checked

- **Tests.** 220 in all, 6 of them new, in `site/tests/jumps.test.js`. The line and the moments it names, on made-up histories: one of each, none where the place is under water or under ice today, the later of two stretches of ice. For each of the 840 places, on the real data: every link's words stand once in its line, its age is one of the maps, and at that age the card's sentence ends with what the link said. The page's wiring, the address a link carries, and the record below.
- **The device pass, a new check on nine screens**, from 320 by 568 to 1440 by 900, with two phones on their side. Lagos's card has its two links, and neither lies on a control. With the links taken out and their words left, every box of the card and the globe is where it was. Each link goes to its time, the card then says what the link said, focus is on the card, and back at today the links are there again.
- **And on one screen**: where motion is allowed, time runs there in about two and a half seconds and shows the ages on the way; by keyboard the first link is the next stop after "Remove pin", and Enter presses it; the link's own address, opened fresh, shows Lagos 445 million years ago under an ice sheet; Mexico City's "about 350 million years ago" is words and not a link; and a pin placed by device location has two links whose addresses hold a time and no place.
- **Every pass, on the final build, in one run.** The device pass: 612 views on 38 screens, all fit, and its record is the same as before on every screen; the new check is the one thing added. Speed, access (31 views, none with a violation, and the lowest contrast 4.71 to 1), the other engines, taps, postcard, motion and draw all passed.
- **Cloudflare's preview of the branch**: the ice link pressed there took Lagos to 445 million years ago.
- **By eye**, on a phone and a computer.

### What was not

- **A real phone.**
- **Whether the maps or the plate model is right** about the places where they differ. The site says they differ.

## A place's own story

28 December 2026. The spec's "place story": a short history of the pin, assembled from its data by fixed templates. Chris chose its form: a guided story in the story player, of two offered. The other was a sheet with every line at once.

### What a visitor gets

A pinned place's name, on its card, is now a link, with a small open book after it. Pressed, it starts that place's own story: three to seven steps, from as far back as the place can be followed to today. Each step runs the globe to its time, turns it to the place, and says one thing. This is Lagos:

1. Start 1 billion years ago, as far back as this globe goes. Sparse evidence puts Lagos about 53° south of the equator.
2. 445 million years ago an ice sheet covers Lagos. No later map shows ice here.
3. 425 million years ago Lagos is about 87° south of the equator, inside today's Antarctic Circle. On this globe it is never farther south.
4. 250 million years ago most of the world's land is one continent, Pangaea. Lagos is about 18° south of the equator.
5. 66 million years ago, on the dinosaurs' last day, Lagos is about 7° south of the equator.
6. 15 million years ago Lagos lies under a shallow sea. No later map shows the sea here.
7. Today Lagos is about 6° north of the equator. It has traveled about 3,600 km over the mantle in 180 million years.

- **It is the same player as the written stories**: Back and Next, "Leave story", the card saying so when time is moved away by hand, and cuts in place of runs where the device asks for less motion. The last button says "Done" and leaves the place pinned, at today.
- **With a place pinned it is also the first row in the list of stories**, under "Jump to a moment": "Lagos through time. A story in seven steps. Where it has been, written from its own record."
- **It works for any pin**: one picked by name, a tap ("this spot near Lima"), "Pick one for me", a link, or the visitor's own location, which stays out of every address as before.

### What a story can say

Ten things, each a fixed sentence with the place's numbers in it. A step is told only where the record makes it worth telling.

| Step | Told when | Read from |
| --- | --- | --- |
| Where the story starts | always: a billion years ago, or as far back as the plate model follows the ground | plate model |
| The farthest south, and the farthest north | it is at least 10° from the place's latitude today, and not the start again | plate model |
| The last sea to cover it | the maps show one, and the place is not under water today | maps of land and sea |
| The last ice sheet | the maps show one, and the place is not under ice today | maps of land and sea |
| Where it was when Pangaea was whole | its ground is at least 250 million years old | the named moment's source, and the plate model |
| Where it was on the dinosaurs' last day | its ground is at least 66 million years old | the named moment's source, and the plate model |
| The last crossing of the equator | it was in the last 540 million years, and the place reached at least 3° on the other side | plate model |
| The last crossing into or out of the tropics | the same | plate model |
| When it moved fastest | that was at least 5 cm a year and twice what it moves now, with at least 50 million years of speeds to choose from | path over the mantle |
| Today | always: where it is, and how far it has traveled | path over the mantle |

A story keeps at most seven. The start and today are always in; the rest are preferred in the table's order, with the lesser of the two ends after the equator. A step within 5 million years of one already kept is dropped, and the steps are told in the order they happened.

Of the 34,304 listed places, 32,759 have a story, and 28,828 of those have all seven steps. Of the 840 places "Pick one for me" draws, 798 have one. The 1,545 without are on young ground, whose record gives fewer than three steps: Osaka's ground, in the plate model, is 30 million years old, and nothing has happened to it in that time that these sentences tell. Such a place keeps a plain name.

### What a story does not say

- **Nothing about east or west.** Only latitude, as everywhere on the site.
- **"The farthest" is looked for in the last 540 million years.** A position older than that is inferred from sparse evidence, which is too little to hang a superlative on. Where the globe does put the place farther that way before then, the step says "It has not been farther south since" and not "never". A story that starts before 540 million years ago says "Sparse evidence puts" in its first step.
- **An ice sheet has no latitude beside it.** The maps and the plate model are two reconstructions, and each puts a place at its own latitude. The first draft said "an ice sheet covers Lima, then about 26° south of the equator", which reads as ice near the tropics and is one model's ice at another model's latitude.
- **Nothing the maps show before the model follows the ground**, for the reason the card's links leave those out.
- **Nothing ahead of today.** The scenarios are sketches, and the story ends at "Done".

### How

`site/src/place-story.js` takes a place's record and returns the story, and holds no data of its own and nothing about any one place. The page gives it the pin's latitude at every million years, its readings from the maps, and its speed and distance as the card works them out, and the story player plays what comes back. A step's sentence about the world, at the Pangaea step and the dinosaurs' step, is the named moment's own line or name, with the moment's own source, so the two cannot drift apart.

Each step is written the fullest way that fits the card. A long name gives way to "this place" before a fact does, and the note about a polar circle or the tropics gives way before that.

The player needed three small changes: a story about the visitor's own pin keeps that pin and leaves it in place after; a step can name two sources; and a step faces the pin as the piece of crust it is, not looked up again from where it is today.

### Found on the way

- **A button cannot be a run of text.** The name was first a button set to lay out inline. Browsers lay a button out as one box whatever it is told, so a long name stopped wrapping where it had wrapped and the card's head grew. The device pass's "same card with a plain name" check failed on all nine screens. The name is now a span, always there, that the page makes a button to the keyboard and to a screen reader only while there is a story to start.
- **Enter pressed twice.** The story moves the focus to its Next button as it starts. Started by Enter on the name, the rest of the same key press landed on Next and skipped the first step.
- **Space played time as well.** Found by the review of the pull request. Space anywhere on the page plays and stops time, except on a button. The name is a span, so Space on it set time running as the key went down and started the story as it came up. The page's key handler now takes anything with a button's role as a button, and the device pass holds Space down on the name and checks that time has not moved.
- **A step with two sources needs fewer words.** On a phone the line "Sources: National Park Service; Cao and others, 2024." wraps to two lines. With 140 characters of words above it, the step ran 5 px past the card on a 360 by 640 phone. Every sentence the templates could write for every listed place was laid out at that width: none took more than five lines, and none under 131 characters that names two sources took more than four. Those steps are now held to 124 characters. Laid out again on the final templates, 273,560 sentences: none takes more than five lines, and none that names two sources more than four.
- **The crossing was a degree late.** The equator step first went to the first million years at which the rounded latitude was on the other side, where the card says "about 1° south". It now goes to the crossing itself, where the card says "on the equator".

### Decided on the way

- **A guided story, not a sheet of lines.** Chris's choice.
- **The name and a small open book are the way in.** The first version had the name alone, underlined in the link color. Chris, on the preview: "The link feels hidden though. What about like a little story book icon or similar to the right of the name of the place?" The book is 14 px, in the link color, and tied to the name's last word by a space that cannot break, so it never starts a line of its own. Name and book are one thing to press. Words beside the name ("Its story") would have wrapped the head to a third line for some names on a small phone. The book does not: with a short name and with the longest on the list, on nine screens, the card's head and everything under it are where they are with a plain name.
- **Three steps is a story.** The spec said five to seven lines. Held to five, Los Angeles and Havana would have none; with three, Havana's is its start, its last sea, and today.
- **The dinosaurs' last day and Pangaea are in.** They are the two times most visitors already know, and "where was my town then" is the question they bring.
- **"Done", not "See what may come next".** The written stories end by going to the fork in the future. A place's own story ends on its own card, where "Into the future" is one press away, and for an island the scenarios do not carry there is nothing next to see.
- **No story until the whole record is in.** The sea maps and the table for the mantle arrive a moment after the first pin. A story written without them would be a poorer one than the same place gets a second later, so the name becomes a link only then.

### What was checked

- **Tests.** 235 in all, 15 of them new, in `site/tests/place-story.test.js`. Each of the ten kinds of step on made-up records: when it is told, when it is not, and its exact words. Names: a spot with no place name, a name too long for a sentence, a name too long for a title. A record too short for a story. Then the real data, for each of the 6,292 larger listed places: every story has three to seven steps that start at the start and end at today, none within 5 million years of the next, none over its room, none with a word about east or west; each latitude a step gives is the pin's own at that time; each sea and each ice sheet is on that map and on no later one; each "never farther" and each "ever since" holds for every million years it claims. The methods page and the list of limits are held to the numbers in the code.
- **The device pass, a new check on nine screens**, from 320 by 568 to 1440 by 900, with two phones on their side, for Lagos and for the longest name on the list. The name is a button with its book after it, on the line the name ends on, 38 px tall to press and on no other control. With the name made plain again, the card's head and every box under it are where they were. The story starts at its first step with the focus on Next, every step is in sight down to its buttons, and "Done" leaves the place pinned at today.
- **And on one screen**: where motion is allowed, time runs to the first step in a few seconds and shows the ages on the way; leaving midway keeps the place and the time; by keyboard, Enter and Space both start it, Space does not also set time running, and seven more presses of Enter finish it; the story is the first row in the list and starts from there; another pin dropped midway is said on the card, and the way back puts the place back; a written story about a place, started over the pin, hands the pin back with its link; Osaka has a plain name, no book and no row, and a press on its name does nothing; and a pin placed by device location has its story with the place in no address.
- **Every story on every phone.** With `--stories` the device pass now also walks the pinned place's own story, and the story of the longest name, on each of the 20 upright phones, and holds them to more than a written story: on a phone that shows the page in one screen, nothing of the card may be out of sight.
- **Every pass, on the final build, in one run.** The device pass: 652 views on 38 screens, all fit. That is 40 more than before, the two stories on 20 phones, and its record is otherwise the same as before on every screen. Access: 33 views, the two new ones a step of a place's own story on a phone and on a computer, none with a violation, and the lowest contrast 4.71 to 1. Speed, the other engines, taps, postcard, motion and draw all passed.
- **Cloudflare's preview of the branch**: Lagos's seven steps, read there one by one.
- **By eye**, at a phone's size and a computer's, and by Chris on the preview.

### What was not

- **Real devices**, beyond what Chris looked at on the preview.
- **A geoscientist's reading.** The sentences are the card's own facts in other words, from the same data, and no surer than it.
- **Whether a story reads well for every place.** The tests hold every story to its rules and its data. Nobody has read 32,759 stories.

## India's run into Asia

29 December 2026. The fifth written story, and the first of the three the spec left for after launch. Chris: "let's start working through the stories."

### The story

Eight steps, forward in time, following a pin on Nagpur, in the middle of India, so that the pin's trail draws the run north.

| Step | Time | What it says | Rests on |
| --- | --- | --- | --- |
| 1 | 140 million years ago | India is far to the south, a piece of Gondwana | [MIT News](https://news.mit.edu/2015/india-drift-eurasia-0504) |
| 2 | 120 | It breaks away from Antarctica and starts north, at about 5 centimeters a year | MIT News |
| 3 | 85 | It parts from Madagascar, about 88 million years ago, and travels alone | [Storey and others, 1995](https://eprints.soton.ac.uk/52426/) |
| 4 | 66 | It speeds up to about 15 centimeters a year, twice as fast as any plate moves today | MIT News |
| 5 | 50 | Its leading edge reaches Asia and it slows. That edge is gone now, which is why a gap still shows | [Meng and others, 2012](https://doi.org/10.1038/srep00925) |
| 6 | 30 | The lost edge has gone down under Asia, and the India we know is pressed against it | Meng and others, 2012 |
| 7 | Today | It still moves north about 5 centimeters a year, and the crust caught between has piled up into the Himalaya | [The Geological Society](https://geolsoc.org.uk/Plate-Tectonics/Chap3-Plate-Margins/Convergent/Continental-Collision) |
| 8 | Today, at Everest | The summit is gray limestone with sea shells in it, laid down off India's northern shore 470 million years ago | [Montana State University](https://montana.edu/everest/facts/summit-limestone.html) |

Its last button goes on to the fork in the future, as the other written stories do, and Nagpur stays pinned there, so a scenario picked next shows where India goes ([below](#the-last-button-keeps-the-place)). Left by "Leave story", it puts back the pin the visitor had, or none.

### The gap

The sources put India's first contact with Asia at about 50 million years ago. This globe, at 50 million years ago, shows open water between the two.

Both are right. The globe draws ground that exists today, carried back on its plate. The part of India that reached Asia first does not exist today: it went down under Asia or was crumpled into the Himalaya. The Geological Society's page puts it at "some 2500 km of India's continental crust". Meng and others have that lost part consumed a little after 34 million years ago, when the thicker India of today came up against Asia.

In the globe's data the two edges that touch today, measured from Thimphu to Lhasa, are about 1,700 km farther apart at 50 million years ago than they are now, about 870 km at 30 million, and close steadily to today. By eye the drawn land is in touch by 30 million years ago.

So the story tells the collision where the sources put it, and owns up to the gap in the same step. It does not move the collision to suit the picture, and it does not pass over the gap.

### Two sentences corrected

Two sentences already on the site said India had run into Asia, at 45 million years ago, over that same visible gap:

- The named moment "India runs into Asia" said: "India has crossed an ocean and run into Asia. The Himalaya rise where the two meet." It now says: "India has crossed an ocean, and its leading edge has run into Asia. That edge is gone now, so a gap still shows here."
- The sixth step of "Pangaea breaks apart" said the same, and now ends the same way.

Both now rest on the Geological Society's page, which says both things: that the collision began 50 million years ago, and that India's edge was lost in it. The list of things to keep in mind has a new line for land lost in a collision.

When those two were written, the check was only that India had closed most of the ocean it crossed. It had. Nobody had looked at whether the two were in touch.

### Held to the data

A test reads each step against the globe's own data at the step's time (`site/tests/stories.test.js`):

- **140 million years ago** Nagpur is at 46° south, with India's east coast 340 km from Antarctica's and its west coast 210 km from Madagascar's.
- **120**: 790 km from Antarctica, Madagascar still at its side, moving 5.4 centimeters a year over the mantle.
- **85**: the gap to Madagascar has opened from 60 km to 360 km, and is 1,000 km by the next step. Asia's edge is 5,800 km away.
- **66**: 16 centimeters a year, three times its speed before and since.
- **50**: 14 centimeters a year, and 7 by 45 million years ago.
- **Since 40**: between 5.0 and 5.5 centimeters a year, and 5.1 today.
- **Today** Nagpur is at 21° north: 67 degrees of latitude from where the story starts.

### Where the sources differ

- **How fast.** MIT News says about 15 centimeters a year; the Geological Society gives 9 to 16; Meng and others about 18. The globe's own fastest is 17. The story says "about 15".
- **When the India of today met Asia.** Meng and others say a little after 34 million years ago. Van Hinsbergen and others (2012) put the "hard" collision at 25 to 20 million. The story says "by about 30", which is what this globe shows.
- **Why India sped up.** MIT's article is about one answer, two sinking plates pulling at once, and names an earlier one, a plume of hot rock. The story says only that geologists have long asked.

### Decided on the way

- **A pin on Nagpur, not on Everest.** A pin gives the story its trail, which is the run itself drawn on the globe. Everest was the first thought, with the story as the journey of its summit. But the rock of the Himalaya was scraped off India's lost northern edge and pushed south, so a pin on Everest carried back with today's India does not mark where that rock was. Nagpur is on ground that rode with India the whole way, and its strip under the timeline is plain land throughout.
- **Everest is the last step, not the subject.** The summit's limestone is the one piece of the lost edge a visitor can picture.
- **No Deccan Traps.** The lava that flooded western India 66 million years ago is a story of its own, and a step on it here would have been a step off the road.

### The last button keeps the place

A story about a place puts its own pin down while it runs. Until now it gave back the visitor's pin, or none, however it ended. So "See what may come next", pressed at the end of a story about India, went to the fork with India no longer pinned, and the futures that followed were about no place at all. Chris found this on the preview.

Now the last button takes the story's place along. Nagpur stays pinned at the fork, as the visitor's own from there: the card says where it would sit 25 million years ahead, a scenario picked next carries it on, and its name is the way into its own story. "Leave story" still puts back the pin the visitor had.

- **It holds for "A sea across Texas" too.** That story ends on the same button, and now arrives at the fork with San Antonio pinned.
- **A pin the visitor had before is replaced**, as it would be by pinning any other place. The other choice was their own place at the fork after a story about another, which reads as a change of subject.
- **A pin placed by device location is replaced the same way**, and nothing of it is in the address afterwards. The address then holds the story's place.
- **A story about no one place leaves the visitor's pin alone**, as before: "Pangaea breaks apart", "How we know" and "Four futures".

In code it is one argument: `storyNext` in `site/src/main.js` leaves the story with `onward` set when its last button names a moment to go on to.

### What was checked

- **Tests.** 237 in all. Two are new, in `site/tests/stories.test.js`: the story runs forward in time, ends today and follows a pin in the middle of India; and each step is true of what the globe draws at that step's time, as set out under "Held to the data". The test that reads the device pass's record of stories now also reads what the last button did.
- **All eight passes**, run on the finished build, each passed.
- **The device pass.** 672 views on 38 screens, and all fit. That is 20 more than before: one more written story walked on each of the 20 phones, every step measured. The record is the same as before on every screen but for that count. On the smallest phone that shows the page in one screen, each of the eight steps fits with nothing of the card out of sight.
- **The last button, a new check on one screen.** After India's story started over a pin on Lagos, the fork is reached with Nagpur pinned, its name the way into its own story, the card saying where it would sit 25 million years ahead, and the notice asking for a scenario. After "A sea across Texas" started over a pin placed by device location, San Antonio is pinned and the address holds San Antonio and nothing of the location. After "Pangaea breaks apart" started over Lagos, Lagos is still pinned. Run against the code as it was before the change, the check fails: Lagos is back at the fork.
- **Access**: 33 views audited, none with violations. The lowest contrast is 4.71 to 1.
- **Speed**: the first visit is 2.18 MB against a budget of 2.5, and the page can be used in about 2.3 seconds on a good mobile connection. The story adds no file.
- **By hand, on a phone size and a computer size**: the eight steps read with their sources; pictures of the first step, the two steps at the gap, and Everest were looked at. With motion and without it, the last button went to the fork with Nagpur pinned, and a scenario picked there ran to its end with the pin carried along.
- **On the preview Cloudflare builds for the branch**: the eight steps and their sources, the last button, and a scenario run on from it, with no errors on the page.

### What was not

- **A geoscientist's reading.** The story adds eight sentences that none has read, and the corrected sentence for the moment at 45 million years ago is one more.
- **Real devices**, beyond Chris trying the story on the preview, where he found the last button.

## Ice at the poles

29 December 2026. The sixth written story, and the second of the three the spec left for after launch.

### The story

Eight steps, forward in time. It follows no pin, because no one place can show both poles: each step turns the globe to the pole it is about.

| Step | Time | Faces | What it says | Rests on |
| --- | --- | --- | --- | --- |
| 1 | 445 million years ago | The Tassili n'Ajjer, in the Sahara | The South Pole is in North Africa, under an ice sheet, and its scratches still mark the rock of the Sahara | [IUGS Geoheritage](https://iugs-geoheritage.org/geoheritage_sites/the-ordovician-glacial-pavements-of-the-tassili-najjer/) |
| 2 | 300 | Southern Africa | Gondwana lies over the pole under ice, in the longest ice age of the past 540 million years | [Montañez and Poulsen, 2013](https://doi.org/10.1146/annurev.earth.031208.100118) |
| 3 | 250 | The South Pole | The ice goes. Land still lies at the pole, but from about 285 to 50 million years ago these maps show no ice sheet anywhere | [Scotese and Wright, 2018](https://doi.org/10.5281/zenodo.5460860), the maps themselves |
| 4 | 90 | West Antarctica | Antarctica is at the South Pole, and green. Rainforest grows on the coast of West Antarctica through months of night | [Imperial College London](https://www.imperial.ac.uk/news/196516/traces-ancient-rainforest-antarctica-point-warmer/) |
| 5 | 50 | The Arctic | Alligators and giant tortoises live on Ellesmere Island, inside the Arctic Circle | [University of Colorado Boulder](https://www.colorado.edu/today/2010/08/24/new-study-shows-how-tortoises-alligators-thrived-high-arctic-some-50-million-years-ago) |
| 6 | 30 | Antarctica | Ice gathers on Antarctica, and about 34 million years ago, as carbon dioxide falls, it spreads across the continent | [Yale University](https://news.yale.edu/2011/12/01/yale-led-team-finds-co2-levels-plunged-antarctica-froze) |
| 7 | Today | Greenland, between North America and Scandinavia | The north freezes last. From about 2.7 million years ago ice sheets grow over North America and Scandinavia, and melt back, dozens of times | [University of Exeter](https://news-archive.exeter.ac.uk/2016/april/title_504264_en.html) |
| 8 | Today | The Arctic Ocean | The North Pole is sea: its ice floats, and is not drawn here. Times with ice sheets are rare, about a quarter of the last 540 million years | [Griffis and others, 2023](https://doi.org/10.1144/SP535-2022-256) |

### What the globe shows

The story was written from the globe's own ice first, and then from the studies. The ice is read from 109 maps, 5 million years apart, back to 540 million years ago.

- **29 of the 109 maps show an ice sheet**, 27 in a hundred. Griffis and others put icehouse climates at about a quarter of the same stretch of time.
- **455 to 445 million years ago**: all of what is now the Sahara is under ice. At 445 the ground at the South Pole is ground of north-west Africa today.
- **335 to 290**: ice on ground that is now South America, Africa, India and Antarctica, and from 310 Australia too, with Antarctic ground at the pole. There is a smaller patch from 365 to 350.
- **285 to 50**: no ice on any map, for 235 million years. For part of that time land lies at the South Pole all the same: at 250, and again from about 100.
- **45 to today**: ice on Antarctica, on a third of it at 45, most of it at 40, and all of it from 30.
- **5 and today**: ice on Greenland as well. No map from 45 to 10 has any ice in the north.

### Every step is at the age of a map

Between two maps the globe blends them. A step at such an age would show a picture nobody checked, so each of the eight is at the age of one map. The story's test fails if a step is moved off one.

### Where the globe and the sources differ

Where a study and this globe disagree, the step says only what is true of both.

- **The rainforest.** The study puts the drill site within 900 km of the South Pole then, which is about 82° south, with four months of polar night. This globe's plate model has the same ground at 74° south. So the step says "the coast of West Antarctica" and "months of night", and gives no distance.
- **Ellesmere Island.** The press release has it well above the Arctic Circle. On this globe it is at 71° north 50 million years ago, so the step says "inside the Arctic Circle".
- **When Antarctica froze.** The atlas shows ice on about a third of Antarctica 45 million years ago and on most of it by 40. Studies date the ice sheet that covered the continent to about 34 million years ago ([Pagani and others, 2011](https://doi.org/10.1126/science.1203909)), with glaciers reaching the sea in East Antarctica well before that ([Gulick and others, 2017](https://doi.org/10.1038/nature25026)). The step says ice "gathers" and then spreads across the continent about 34 million years ago, and it stands at 30, where the map shows the whole continent white. A new line in the list of limits gives the difference in numbers.
- **How long the old ice ages lasted.** The maps show the Sahara under ice on three maps in a row, and ice on Gondwana from 335 to 290. The list of limits already says that an ice age shorter than the gap between maps can be missed or stretched. Step 3 gives "about 285 to 50" as what these maps show, which is all it claims.
- **"Dozens of times".** The Exeter release counts more than 50 switches between cold and warm since 2.7 million years ago. Whether that is 50 ice ages or 25 depends on how a switch is counted, so the step says "dozens".

### Decided on the way

- **It ends at today, with "Done".** The other written stories end by going on to the fork. The scenarios say where the land may go and nothing about ice, and a button offering what may come next, at the end of a story about ice, would seem to promise that.
- **The North Pole gets the last step.** When ice was first drawn on the globe, Chris asked whether it was right that the North Pole so often shows as open sea. It is, and a story called "Ice at the poles" that ended on a blue North Pole without a word would raise the same question in every visitor.
- **No Snowball Earth.** The ice ages of more than 600 million years ago are older than the maps, so the globe has nothing to show for them.
- **No last ice age.** The ice that reached Long Island 20,000 years ago ([Paleontological Research Institution](https://earthathome.org/hoe/ne/glaciers/)) came and went too quickly for a globe whose steps are a million years. Step 7 says the northern sheets "melt back, dozens of times", and today's map, with ice on Greenland alone, is one of the melted-back times.
- **"Green".** The study's word is that Antarctica was covered in dense vegetation, and the globe draws bare land in the same tan as anywhere else.

Along the way the note at the top of `site/src/stories.js` was corrected. It still said a story about a place always puts the visitor's pin back, which stopped being true with the last button.

### What was checked

- **Tests.** 239 in all. Two are new, in `site/tests/stories.test.js`. One holds the story's shape: forward in time, every step at the age of a map, ending at today. The other reads each step against the globe's data, as set out under "What the globe shows", and reads the new line in the list of limits against the same numbers.
- **All eight passes**, run on the finished build, each passed.
- **The device pass.** 692 views on 38 screens, and all fit. That is 20 more than before: one more written story walked on each of the 20 phones, every step measured. The record is the same as before on every screen but for that count.
- **Access**: 33 views audited, none with violations. The lowest contrast is 4.71 to 1.
- **Speed**: the first visit is 2.18 MB against a budget of 2.5, and the page can be used in about 2.4 seconds on a good mobile connection. The story adds no file.
- **By hand, on three phone sizes and a computer size**: the eight steps read with their sources, each fits its card, and a picture of every step was looked at: the ice sheet with the South Pole inside it at 445 and at 300, bare land at the pole at 250 and at 90, the Arctic without ice at 50, Antarctica white at 30, and Greenland's ice beside an open Arctic Ocean today.
- **On the preview Cloudflare builds for the branch**: the eight steps and their sources, with no errors on the page.

### What was not

- **A geoscientist's reading.** The story adds eight sentences, and the list of limits one, that none has read.
- **Real devices**, beyond Chris trying the story on the preview.

## Before Pangaea

29 December 2026. The seventh written story, and the last of the three the spec left for after launch.

### The story

Eight steps, forward in time, from the start of the globe's record to Pangaea, where "Pangaea breaks apart" begins. It follows no pin.

| Step | Time | Faces | What it says | Rests on |
| --- | --- | --- | --- | --- |
| 1 | 1 billion years ago | The core of North America | No map is this old. The globe draws the continents' old cores, as one model has them | [Cao and others, 2024](https://doi.org/10.1016/j.gsf.2024.101922), the plate model |
| 2 | 900 million | The same | Many of the cores have gathered around North America's as a supercontinent, Rodinia, which lasts 150 million years | [Li and others, 2008](https://doi.org/10.1016/j.precamres.2007.04.021) |
| 3 | 750 | The ocean opening west of it | Rodinia starts to break up along North America's western side. On this globe Australia and Antarctica pull away | Li and others, 2008 |
| 4 | 700 | The core of North America, on the equator | Ice reaches the sea even at the equator: Snowball Earth. No map is this old, so the globe draws none of it | [Hoffman and others, 2017](https://doi.org/10.1126/sciadv.1600983) |
| 5 | 500 | Southern Africa | The maps begin at 540. By 500 the southern cores are one continent, Gondwana, which holds most of the world's land | [ConnectSci](https://connectsci.au/news/news-parent/10084/Gondwana-was-a-supercontinent-after-all) |
| 6 | 420 | Scotland | An ocean closes. North America and northern Europe have met, raising mountains from Scandinavia through Scotland | [The Geological Society](https://www.geolsoc.org.uk/Plate-Tectonics/Chap4-Plate-Tectonics-of-the-UK/Caledonian-Orogeney) |
| 7 | 300 | The Appalachians | Gondwana arrives. Africa meets North America, and the Appalachians rise, probably as high as today's Alps | [National Park Service](https://www.nps.gov/subjects/geology/plate-tectonics-collisional-mountain-ranges.htm) |
| 8 | 250 | Pangaea | Nearly all the land is one continent, Pangaea, at least the fourth supercontinent in 2 billion years | ConnectSci |

Its last button is "See what may come next", and goes on to the fork. Where motion is allowed the run there takes under five seconds and passes through Pangaea's whole break-up on the way.

### Half of it is older than the maps

The first four steps are before 540 million years ago. The globe has no maps there, draws the old cores of the continents in flat tones, and marks the timeline with a dotted line. Published models differ this far back. So each of the four says what it is showing:

- Step 1 says no map is this old, and that the cores are drawn "as one model has them".
- Step 2 says "many" of the cores, because on this globe India and central Africa are an ocean away from Rodinia.
- Step 3 says "on this globe" before it names Australia and Antarctica. Which continent lay off North America's western side has long been argued, and Li and others' own picture puts South China there, between the two.
- Step 4 tells what the ice did and says outright that the globe draws none of it.

"Ice at the poles" left Snowball Earth out because the globe has nothing to show for it. Here the step is about that time, and leaving it out would be the stranger choice.

### Held to the data

The plate model moves each piece of land rigidly, so two places are on one continent for as long as the distance between them does not change. A new test reads every step that way.

- **Rodinia.** From 900 to 800 million years ago the core of North America keeps a fixed distance from places in northern Europe, Siberia, Amazonia, West Africa, southern Africa, Australia and Antarctica, all within 7,500 km. India and central Africa are more than 9,000 km off.
- **The break-up.** Australia and Antarctica ride with North America's core from 930 to 780. By 750 Australia has gone from 3,570 km to 6,580 km from the middle of that core, and Antarctica from 4,080 to 5,760. Northern Europe, Amazonia, West Africa and southern Africa have not moved against it. Siberia has, from 790 on, but nearer by 1,400 km and not away, so the step says Australia and Antarctica "pull away" and does not say "first".
- **Gondwana.** Amazonia and West Africa are 7,800 km apart at 600 million years ago and 1,990 km from 520 on. From 500 to 250 no southern core moves against another.
- **The ocean that closed.** North America's core and northern Europe's ride together until 600, and are twice as far apart by 500. Scotland and Stockholm are 6,480 km apart at 500 and 1,310 km from 420 on, as they are today.
- **Africa's arrival.** New York and Casablanca are 8,300 km apart at 500, 4,800 at 400, and 1,590 from 300 on.
- **Pangaea.** By 250 the cores of north and south all ride together, and Siberia is as near northern Europe as it is today.

### Where the sources differ

- **When Rodinia came apart.** Li and others have rifting from about 825 million years ago and the first break along North America's western side "possibly as early as 750". On this globe Australia and Antarctica begin to leave at about 770. The step says "about 750" and "starts".
- **Snowball Earth came twice.** Hoffman and others date one glaciation from about 717 to 659 million years ago and a second, shorter one that ended about 635. The step stands at 700, inside the first, and tells of one.
- **When Gondwana was whole.** The ConnectSci piece has it coming together from 750 to 550. On this globe its last joins are between 550 and 520, so the step says "by 500".
- **When Pangaea was made.** The same piece puts the merger at about 335 million years ago, the National Park Service has the continents colliding 300 million years ago, and the U.S. Geological Survey has Africa meeting North America around 270. On this globe New York and Casablanca stop closing at 300. The step says "about 300".
- **How many supercontinents.** "At least the fourth in 2 billion years" is the count in the ConnectSci piece, whose subject is that Gondwana should be counted at all. Counts differ with the definition.
- **How high the Appalachians were.** The Park Service says probably as high as the ranges from the Himalaya to the Alps today. The step takes the lower end.

### Decided on the way

- **It runs forward and stops at Pangaea.** The first story starts there, so the two read as one. And a story about the making of a supercontinent ends well on the button that leads to the four scenarios for the next.
- **Plain names.** "The core of North America" and "northern Europe", not Laurentia and Baltica. Rodinia, Gondwana and Pangaea are the only names a visitor has to carry.
- **No older supercontinents.** The globe goes back a billion years, and the ones before Rodinia are older than that.
- **No Cambrian explosion.** Step 5 is where the maps begin and where animal life takes off, and it only has room for one of them. The globe is about the land.

### What was checked

- **Tests.** 241 in all. Two are new, in `site/tests/stories.test.js`. One holds the story's shape: forward from the start of the globe's record, ending at Pangaea where the first story begins, with each of its four oldest steps saying what the globe is and is not showing. The other reads each step against the plate model, as set out under "Held to the data".
- **All eight passes**, run on the finished build, each passed.
- **The device pass.** 712 views on 38 screens, and all fit. That is 20 more than before: one more written story walked on each of the 20 phones, every step measured. The record is the same as before on every screen but for that count.
- **Access**: 33 views audited, none with violations. The lowest contrast is 4.71 to 1.
- **Speed**: the first visit is 2.18 MB against a budget of 2.5, and the page can be used in about 2.3 seconds on a good mobile connection. The story adds no file.
- **By hand, on three phone sizes and a computer size**: the eight steps read with their sources and each fits its card. A picture of every step was looked at, and for step 3 the globe was tried facing three ways before the one that shows the ocean opening between North America's core and Australia was kept. The last button was pressed with motion and without it: both arrive at the fork with the notice asking for a scenario.
- **On the preview Cloudflare builds for the branch**: the eight steps and their sources, with no errors on the page.

### What was not

- **A geoscientist's reading.** The story adds eight sentences that none has read, and four of them are about a time where published models differ most.
- **Real devices**, beyond Chris trying the story on the preview.

## Sea floor colored by age

31 December 2026. The spec's line: "Sea floor colored by age in the plates view", a Should. It is also the first of the spec's three evidence layers: "Ocean floor colored by age, youngest at the ridges", shown for the claim that oceans grow outward from ridges and the floor records it.

### What a visitor gets

The plates view has a second switch, "Sea-floor age": a button above "Plates view" on a computer, and a link at the end of the plates view's key on a phone. With it on, the sea floor takes a color for its age: pale straw where it is new, at the ridges, then amber, clay and plum, to indigo for the oldest. A key under the timeline says so: "Sea floor: new", a bar of the colors, "180 million years or more". The Atlantic shows the idea at a glance, with a pale stripe down its middle and darker bands out to both shores.

Moving time changes the colors, because each strip of floor is shown at the age it had at that moment: its age today less the time gone back. Floor that is plum today is nearer clay 50 million years ago, and is not on the globe before it formed.

While the ages show, the plates give up their tints, land turns one pale tone, and water without an age another. Boundaries, streaks, outlines and labels stay as they are, and the credit under the globe names where the ages come from.

![On a phone and on a computer, 60 million years ago: the Atlantic colored by the age of its floor, pale at the ridge and darker toward both shores](img/sea-floor-age.webp)

### Where the ages come from

The [present-day age grid of Seton and others (2020)](https://earthbyte.org/a-global-dataset-of-present-day-oceanic-crustal-age-and-seafloor-spreading-parameters/): the age of the sea floor today, with a value every 6 arc-minutes. Its authors built it from magnetic anomalies picked out across the oceans and from the plate model of Müller and others (2019).

A new step of the data build, `pipeline/floor_age.py`, makes a picture of it for the globe: 2,048 by 1,024 pixels, the size and layout of the relief picture, so the plates carry both the same way. One channel holds the age in steps of 1.4 million years, and another how much of the pixel is sea floor with an age. It is stored without loss, because a lossy picture would move the ages, and weighs 248 KB. A visit fetches it only when the switch is first pressed.

What the build recorded (`pipeline/results/floor_age.json`):

- **The picture against the grid.** At the middle of the million pixels that are all sea floor, the picture is a median 0.37 million years from the grid, within 1 million years at 95.9% of them and within 3 at 99.6%. The worst single pixel is 60.5 million years off.
- **How much floor, and how old.** 57.4% of the globe has an age. Half of that floor is younger than 55 million years and nine tenths younger than 133. Under six parts in a thousand are older than 180, and the oldest patch is 339 million years old.

**The license.** CC BY 4.0. The dataset's own license file says so: [`LICENSE.txt`](https://earthbyte.org/webdav/ftp/earthbyte/agegrid/2020/LICENSE.txt) at the top of its 2020 folder, one folder above the grids. Its first line reads: "This work is licensed under the Creative Commons Attribution 4.0 International License." It was found after the pull request for this was opened. Until then the license rested on the dataset's page, which says the work is under Creative Commons Attribution 4.0 without saying which files that covers, because the README beside the grids names no license. Phase 0 had left it as "to confirm".

### The grid, not the plate model's strips

There were two ways to get an age. The plate model already says when each strip of ocean plate begins, so strips could have been colored from the model at no cost in data. The grid is a measurement, and a new file.

The build compares them at 507,958 spots of sea floor. The model has the spot form later than the grid dates it at 93% of them, by a median 5.3 million years, and for a tenth of the floor by 13.8 or more. The two are within 10 million years at 78%. Colored from the model, the floor would have read too young nearly everywhere, and in blocks. Chris was shown both on one picture and chose the grid.

### What it shows at an earlier time, and what it cannot

- **A strip leaves before its color is palest.** The grid is a map of today, and the globe carries it back on the plates. The plate model moves the floor in whole strips, each from the moment the model has it formed. Where the model is later than the grid, a strip is still some millions of years old in color at the moment it leaves the globe, and a plain gap is left between the colored floor and the ridge it came from. In the middle of the Pacific, at 17° north and 160° west, the grid dates the floor to 104 million years and the model's strip there begins at 83. At 90 million years ago the globe draws no floor at that spot, and the nearest floor it does draw has the color of about 40 million years, not of new floor.
- **Lost floor has no color.** Sea floor that has since sunk into the mantle is on no map of today. The globe already drew it as one plain tone, and still does.
- **Land and shelf seas have no age.** A shallow sea over a continent's edge lies on continental crust, which the grid does not date.
- **Nothing ahead of today.** No one has an age for floor that has not formed, so the switch is not there in a scenario.

Two lines under "What to keep in mind" say all of this in the app and on the methods page, and the methods page's passage on the sea floor now points to the switch.

### Decided on the way

- **Color means one thing.** With the ages on, the plates' tints would have been a second meaning of color on the same globe. They give way to two plain tones, and the boundaries alone say where the plates are.
- **The colors end where the key ends.** The ramp's last stop is 180 million years, and older floor keeps that color, so the key can say "180 million years or more" and be exact.
- **Every stop is darker than the one before.** The order reads by lightness alone and does not rest on telling the hues apart. A test holds it.
- **A button where there is room, a link where there is not.** On a stage from 1,000 by 560 px the switch is a second button that comes in above "Plates view", in the corner the round globe leaves free, and nothing else moves. A first try put it beside "Plates view" and pushed the links for outlines and latitude lines along, which ran them into the globe's lower edge and its axis pin on common laptop sizes. On a phone or a small window there is no such corner, and it is a link, "Sea-floor age: off".
- **The link is the last thing in the plates view's key.** It was first put beside "Speed: normal", with the other settings. The device pass showed what that cost: on phones 700 px tall and taller that row is already full, the link wrapped onto a row of its own, and the keys took 32 px more from the globe and the card in the plates view, whether the ages were on or not. In the plates view's own key it shares a row that is there anyway. It is as tall as the key's words, so the row is no taller for it, and the 24 px a finger needs reach up over the row above, which holds nothing to press.
- **The key takes the place of the key to the paths.** Under 1,404 px of width the row the keys already take has no room for both, and the key to the paths says the least of the four. So pressing the switch changes the size of nothing: not the globe, not the card, not the page.
- **Two phones pay a row.** On a phone 430 px wide the plates view's key filled one row exactly, and the link takes it to two: the globe there is 16 px shorter in the plates view than it was. On the smallest phone, 320 px wide, the key runs to a third row while the ages are on, and the page, which scrolls there already, is 15 px longer.
- **It stands down where it cannot do its job.** Ahead of today. On a phone held on its side, which has no keys under the timeline: colors without their key would be a puzzle, so a phone turned on its side puts them away and brings them back when it is upright again. And while a story is told, because every story was written and checked against the globe as it was drawn then.
- **Nothing is kept.** The switch is not in the address and not in the browser, which the About page promises stores nothing. A shared link opens without the ages.
- **Not yet in a story or on a pin's card.** "How we know" has a step about new floor forming at a ridge that could turn the ages on, and a pin on the sea floor could say when its floor formed. Both are left for later.

### What was checked

- **Tests.** 256 in all. Fifteen are new, in `site/tests/floor-age.test.js`: the colors and their order, the key drawn from the same stops, the picture and what the build recorded of it, both forms of the switch and the one rule they follow, that the ages are fetched only when asked for, what the globe's shader does with an age, the credit, and the records below.
- **All eight passes**, run on the finished build, each passed.
- **The device pass.** 788 views on 38 screens, and all fit. That is 76 more than before: the plates view with the ages on, with a place pinned and without, on every screen. On every screen the record is what it was before, but for those two views, and each of them takes exactly the room the plates view does.
- **The switch, on ten screens** from a 320 px phone to a 1,920 px monitor: one switch in the plates view and none out of it or ahead of today; at least 24 px tall and under no other control; where it is a button, clear of the globe, by 9 px at the least; pressing it brings the key and the colors and leaves the globe its size; and the picture of ages is fetched when it is first pressed, once, and not before.
- **The colors the globe draws.** The pass reads the globe's own picture at spots whose age the grid holds steady, and finds which age of the key each color is. New floor at the East Pacific Rise, 1 million years old, is drawn as 1.1. The middle of the Pacific, 104, as 102.2. Old floor in the west Pacific, 166, as 165.2. That last spot has no sea floor at the same longitude south of the equator, so a picture read upside down would have failed. The middle of the Pacific 50 million years ago, when it was 54, is drawn as 57.9. Land and a shelf sea are drawn in a plain tone.
- **Standing down.** A phone turned on its side with the ages on puts them away with the keys and brings them back when it is upright again. A story begun with the ages on has no switch, key or color in any of its steps, and they are back when it is left.
- **Access**: 35 views audited, the new view among them on a phone and a computer, none with violations. The lowest contrast is 4.71 to 1.
- **Speed**: the first visit is 2.19 MB against a budget of 2.5, and the page can be used in about 2.3 seconds on a good mobile connection. The speed pass now counts the picture of ages among the files a first visit must not fetch, and it fetched none.
- **Another engine.** WebKit, the engine under Safari, fetched the picture, handed it to the globe at its stored size and showed the key. Firefox has no WebGL 2 on this machine, so there the globe, and the ages with it, were not drawn at all.
- **The host pass**, on this machine: 27 data files, each the file the manifest describes, 6.34 MB on the wire.
- **After the license was recorded from the license file**, which changes the manifest's words and so the name of the folder the data is served from, the host pass and the speed pass were run again on that build. Nothing else in the build changed, and the other six passes stand as run.
- **By hand**: pictures of the globe with the ages on at today and at 60, 100 and 170 million years ago, on phone sizes and computer sizes, were looked at, and the two tones for land and for water without an age were chosen that way.
- **On the preview Cloudflare builds for the branch**, on a phone size and a computer size: a first visit fetched neither age file; the switch brought both, each kept by the browser for a year; the key, the colors and the credit showed; and the page had no errors.

### What was not

- **A geoscientist's reading.** Two new lines under "What to keep in mind", one sentence on the methods page and the layer's note in the Sources sheet are unread, and so is the choice to show a strip's age less the time gone back.
- **Color vision.** The order of the colors rests on lightness, which a test holds, but the colors were not put through a simulation of color-vision differences or tried by anyone who has one.
- **Real devices.** None yet. Safari on an iPhone and Firefox with WebGL 2 are not covered by any pass.

## Where a pinned place's ground begins

31 December 2026. Chris found it, on young sea floor: going back from the place's card, time "stops when the sea floor was created, which is probably what we want. But it's less obvious that's what's happening", and "the Go further back button still exists but doesn't change anything."

### What was there

A place's card has a button to run back through time: "Into the past" at today, "Go further back" after. The run stops at the oldest age the place's ground has, since before that the plate model has no ground to follow. Two things were wrong at that stop.

- **The button stayed up with nothing left to do.** The run stopped at the ground's age rounded down to a whole million years. The button was taken away once time was within half a million years of the ground's age itself. So for ground whose age has a fraction above a half the two disagreed: floor that formed 47.9 million years ago stopped the run at 47, the button waited for 47.4, and pressing it ran to 47 again. On a quarter-degree grid, a third of the spots of sea floor are like that.
- **Nothing said why time had stopped.** The card read like any other moment: where the place sat, and how far it has moved since. The words "This ground did not exist yet" were there only for a visitor who dragged the timeline further.

Neither came with the sea floor's ages. With them on, the floor's color makes the stop easier to read, which is how it was noticed.

### What a visitor gets

At the oldest moment its ground has, the note on a place's card now ends: **"On this globe its crust had just formed: this is as far back as it goes."** The button to go further back is gone there, and "Back to today" is the one step left.

"On this globe", because the plate model decides when a piece of crust begins, and other sources can date it otherwise: the age grid behind the sea floor's colors dates most floor a few million years older.

### How

One function, `oldestRest` in `site/src/time.js`, gives the oldest age at which time can rest while ground of a given age exists: whole millions of years from ten on, tenths under ten, which are the ages the timeline rests on. A new pin's first run, the button's run, the rule that takes the button away and the card's sentence all ask it. A test holds that nothing rounds the ground's age a second way.

### Decided on the way

- **The run still stops there.** A place's own run is about the place, and before its ground formed there is nothing of it to show. The play button under the globe still runs on past it, as it always has, and the card then says the ground did not exist yet.
- **Said in the card's note, not in a notice.** A notice at the foot of the globe goes after four seconds. The sentence is true for as long as time rests there, and the card is where a visitor looks for what the place was doing.
- **Not said of ground as old as the timeline.** There time stops for every place, and the timeline's own end says so.
- **The strip under the timeline was left as it is.** It does not mark where a place's ground begins. For a spot of sea floor the old maps hold a record only at today, so its strip is hatched, for "no record", through nearly all of its past, before the floor formed and after alike. Seven places were read to be sure of that. A mark on the timeline where the ground begins is left for later, and so is an entry in the strip's key for the hatching.

### What was checked

- **Tests.** 260 in all. Four are new, in `site/tests/time.test.js`: the shared age and that the timeline can rest on it, the card's sentence at that age and on either side of it, that the run, the button and the sentence all ask the one function, and the record below.
- **The device pass, a new check**: the card's button pressed from today on three places, sea floor that formed 47.9 and 10.9 million years ago and Honolulu at 83, on a phone where the device asks for less motion and on a computer where a run is allowed. Each time the run stops at the oldest age the ground has, the card's note ends with the new sentence, and the button is gone. One step older, by a link, the card says the ground did not exist yet. On the page as it was, the button was still up at 47 and at 10, which this check does not let pass.
- **All eight passes**, run on the finished build, each passed.
- **The device pass in all.** 826 views on 38 screens, and all fit. That is 38 more than before: young ground at its oldest moment, on every screen. On every screen the record is what it was but for that view.
- **What the longer note costs.** The new view is the tightest for the globe on two phones: 184 px on a 360 by 800 phone, where the least was 188, and 193 on a 375 by 812, where it was 207. The floor is 170. On the smallest one-screen phone, 360 by 640, the card scrolls inside itself by 9 px at that moment, as it already does in the deep past.
- **Access**: 35 views audited, none with violations. **Speed**: the first visit is 2.19 MB against a budget of 2.5. **Another engine**: WebKit passed its visit.
- **By eye**, on a phone size and a computer size, and on the preview Cloudflare builds for the branch, with motion and without.

### What was not

- **A geoscientist's reading** of the new sentence.
- **Real devices.** The measurements come from a test browser set to each screen's size.

## Where a place's strip begins, and a name for its hatching

31 December 2026. Two things left open by the fix before this one, which Chris asked for together: a mark on the timeline where a pinned place's ground begins, and an entry in the key for the hatched part of the strip.

### What was there

With a place pinned, a strip under the timeline shows its record of land, sea and ice. It ran from the oldest map, 540 million years ago, to today for every place, hatched wherever the maps held no reading. Two things were unsaid.

- **The key had no entry for the hatching.** It lists what a place has been, in the strip's own colors, and the hatching was in none of its five entries.
- **Nothing on the timeline showed where a place's ground begins.** A spot of sea floor that formed 48 million years ago had a strip 540 million years long, hatched nearly all the way, before the floor formed and after alike. For a spot of sea floor the old maps hold a reading only at today.

### What a visitor gets

- **The strip goes back as far as the place does.** It starts where the place's ground begins, or at the oldest map if the ground is older than the maps. Before its ground formed there was no such place on this globe, so nothing is drawn.
- **Two words mark the start: "Ground begins".** They sit in the strip's own row, in soft ink, and end at that age. For ground older than the maps, such as San Antonio's at 600 million years, the strip starts later, at the oldest map, and the words end in a stroke of their own. They are left out where the row has no room for them: on a phone, for ground older than some 300 to 400 million years, depending on the phone's width.
- **The key says "No record"** beside a hatched swatch, when the place's strip has some hatching.
- **The tag under the pointer** on a computer says "its ground did not exist yet" for ages before the ground formed, where it said "no record".
- **Ground that formed today has no strip.** Reykjavik sits on crust the model dates to the present, and its strip would have no length.

### Decided on the way

- **The start of the strip is the mark.** A separate mark on a strip that still ran the full length would have had to explain itself. A strip that starts where the place does needs two words.
- **The strip now sides with the plate model.** For about one place in ten the maps hold readings from before the model has any ground there, and the strip drew them, under a card that said the ground did not exist yet. The strip and the card now agree. The line on a place's whole record, at today, still reads from the maps, and the list of what to keep in mind says that the strip leaves those older readings out.
- **Words, and only where they fit.** Two words in a row that is otherwise empty to the left of a short strip cost nothing. Where the strip starts near the timeline's left end there is no room, and the strip's start is left to speak for itself.
- **"No record", as the site already says it.** The tag under the pointer and a postcard's key use the same words for the same hatching.
- **A postcard's strip is left as it is.** It is one band the full width of the card, with its own sentence for a key, and a band that stopped part way across would read as a fault in the picture.

### What was checked

- **Tests.** 263 in all. Three are new, in `site/tests/sea.test.js`: where a strip starts for young ground, old ground, ground that begins between two maps and ground that formed today; that the page draws that strip, marks its start, names the hatching and words the tag; and the record below.
- **The device pass, a new check**, on a phone and a computer, for five places. Young sea floor and Honolulu have strips that start where their ground begins, the younger nearer today, with the mark ending there. San Antonio, whose ground is older than the maps, and Lagos, whose ground is as old as the timeline, both start at the oldest map; San Antonio has a mark of its own on the computer and none on the phone, and Lagos has none. Reykjavik has no strip, key or mark. The key says "No record" exactly where a strip has hatching. On the computer, the tag under the pointer says "A spot: its ground did not exist yet" to the left of the young floor's strip.
- **All eight passes**, run on the finished build. Seven passed outright. The pass for other engines missed once, in WebKit, and passed when run again: it had measured the postcard's picture in the moment after it was shown and before the engine had decoded it, which has nothing to do with this change. That pass now waits for the picture's size before it reads it.
- **The device pass in all.** 826 views on 38 screens, and all fit. On every screen its record is the same as before, number for number: the new key entry and the shorter strip cost no view any room.
- **Found in review.** On a short phone the strip is put away ahead of today, to give the scenarios its room, and the words "Ground begins" were left standing without it. The rule that hides the strip now hides the mark too, a test holds that for every such rule, and the new check has the case: Honolulu on a 360 by 640 phone, in the past and ahead of today. It misses on the build before the fix. The device pass was run again in full on the fixed build; the other seven passes stand as run on the build before that one rule changed.
- **Access**: 35 views audited, none with violations. **Speed**: the first visit is 2.19 MB against a budget of 2.5.
- **By eye**, on a phone size and a computer size, for young sea floor, Honolulu, San Antonio and Reykjavik.
- **On the preview Cloudflare builds for the branch**, on a phone size and a computer size: the strip, its mark and its key for young sea floor and for San Antonio, with no errors on the page.

### What was not

- **A place with every kind of reading and some hatching**, on a narrow phone. Its key would have six entries, which may take a second row there. The places the passes pin have at most four.
- **A geoscientist's reading**, and **real devices**.

## Moments first in the sheet the time opens

31 December 2026. Chris, looking at the sheet on his phone: it is named "Jump to a moment", its first section is stories, and nothing tells a story from a moment.

### What was there

Pressing the time opens a sheet, "Jump to a moment". It listed the stories first, seven of them, or eight with a place pinned, and then the ten named moments. A heavier rule between the two was all that set them apart. On a phone the sheet opened on a screen of stories, under a name that promised moments, and the first moment was a scroll away.

The order dates from when there were two stories. Each story written since joined them there.

### What a visitor gets

- **The moments come first**, from just ahead of today back into the past, as before.
- **The stories follow under a heading of their own.** A heavier rule, then "Stories", set as the sheet's own name is, then one line: "A story takes you through several moments, one step at a time." A pinned place's own story is still the first of them.
- **A link at the top of the list, "Skip to the stories".** It brings that heading up under the sheet's name and hands the keyboard the first story.
- **"Show me a story" is as it was.** It opens the same sheet with the stories alone, under the name "Pick a story", with no moments, no link and no heading.

### Decided on the way

- **The sheet lists first what its name promises.** The other way round, a new name for the sheet, would have had to cover both kinds, and the time that opens it is a moment.
- **A heading with a sentence, not a label.** What a visitor lacked was what a story is. The line says it in terms of the rows above: a story is several moments, taken in steps.
- **The link is there because the stories moved down.** With a place pinned, the card's own link starts that place's story, and this sheet is the only way to the seven written ones. They now sit below ten moments, out of sight when the sheet opens, and one line at the top says they are there. It was not part of what Chris asked for; it was put to him with the preview, and he said it looks good.
- **The sheet's name stays put while the list scrolls.** It reads "Jump to a moment" above the stories too. A name that changed as the list moved would be one more thing to notice, and the heading under it says where the reader is.

### What was checked

- **Tests.** 264 in all. One is new, in `site/tests/moments.test.js`: the order the list is filled in, the heading's words, a pinned place's story leading the stories and not the sheet, what the link does, what "Show me a story" hides, and the record below.
- **The device pass, a new check**, on a 390 by 844 phone, a 320 by 568 phone and a 1280 by 720 computer. Opened from the time, the sheet lists the link, ten moments, the heading and seven stories, in that order, with the row for today marked. The link is 44 px tall. Pressing it puts the heading straight under the sheet's name, in full and with air over it, with the keyboard on the first story. A moment's row still jumps there and closes the sheet. With Lagos pinned, "Lagos through time" is the first story. From "Show me a story" the sheet is named "Pick a story" and holds seven stories and nothing else. The sheet is never wider than its screen.
- **Found by eye.** On a 320 px phone the sheet's name takes two lines, and the link, which scrolled by a fixed amount, left "Stories" 6 px under it. The link now measures the name and puts the heading about 18 px clear of it on both phones, and the new check asks for that air. On the computer the list ends before the heading can come that far up, and it sits 32 px clear.
- **All eight passes**, and all passed. They were run on the build before the link learned to measure. The device pass was then run again in full on the finished build; the other seven stand as run before that one change, which touches nothing but what the link does when pressed.
- **The device pass in all.** 826 views on 38 screens, and all fit. Its record of those views is the same as before on every screen: the sheet lies over the page and moves nothing under it.
- **Access**: 35 views audited, the sheet among them, none with violations. **Speed**: the first visit is 2.19 MB against a budget of 2.5.
- **By eye**, on a phone size and a computer size: the sheet opened from the time, with and without a place pinned, after the link, and opened from "Show me a story".
- **On the preview Cloudflare builds for the branch**, on the same two sizes: the same rows in the same order, and no errors on the page. Chris was sent that preview and pictures of it, and said it looks good.

### What was not

- **A screen reader's reading of the list.** The heading is a real heading inside the list, which the audit accepts; how each reader announces it was not heard.
- **Real devices.**

## Two finishers for the sea floor's ages

1 January 2027. Two things left open when the sea floor was first colored by its age: a pin that says the age under it, and "How we know" told with the ages where it explains them.

### What a visitor gets

- **The age under a pin.** With "Sea-floor age" on and time at today, a pinned place's card says it: "The sea floor under it is about 48 million years old." It is the number the color under the pin stands for. It takes the place of the hint to move the timeline, or comes before the line on the place's own record where there is one.
- **"How we know", told with the ages.** Step 2, where new floor forms at a ridge and moves away to both sides, and step 3, where the strips are dated and the young ones taken away, now show the floor colored by its age, with the key. The Atlantic at step 2 is the picture of what the words say: palest along the ridge and darker toward each shore.

### Decided on the way

- **The measured age, not the model's.** The grid of measured ages is what the colors are drawn from, and the card gives the same. The plate model that moves this globe has the same floor begin a little otherwise, typically by about 5 million years, and it is the model that decides where a run back in time stops. The list of limits now says that the two can be that far apart.
- **Only while the ages show, and only at today.** The plates view shows no speed or distance line, so the card never sets the measured age beside the model's "since its ground formed". In the past the card speaks of where the place sat, by the model, and a measured age beside "its crust had just formed" would read as a contradiction.
- **No new line on the card.** On most sea floor the note at today was only the hint to move the timeline. The age takes its place.
- **"Crust" where the place is land today.** The grid has ages under Iceland and under ocean islands. Reykjavik's card goes on to say the place was never clearly under the sea, so "sea floor" there would argue with the next sentence.
- **Read from the picture the colors come from.** The page reads one pixel of it through a canvas. That adds no data file, so the data bundle and its record on the host stand as they were. Some browsers blur or blank what a page reads back from a canvas. The reader first reads back a color it has just painted, and where that comes back changed it reads nothing: the card goes without the line sooner than say a wrong age.
- **Two steps, and their words as they were.** A phone on its side has no keys and is shown no colors, and the picture of ages may not arrive, so a step's words cannot lean on the colors. These two already say what the colors show. The steps at 150 and 180 million years ago stay plain: little dated floor is left that far back, and their subjects are the trenches and the record running out.
- **No switch in a story.** The ages come and go with the step, as the plates view does. The visitor's own switch is as they left it when the story ends.
- **The picture is asked for when the story starts**, a step ahead of where it is shown. If it does not come, the story is told without it.

### What was checked

- **Tests.** 271 in all, seven of them new: the pixel that holds a place, when a pixel stands for an age, the card's words, where the line goes and when it is left out, the reader with a stand-in canvas that answers honestly, blurs or refuses, the steps marked to be told with the ages, and the two records below.
- **The card against the picture**, a new check in the device pass, on a 390 by 844 phone and a 1280 by 720 computer. The pass reads the picture itself and compares. Sea floor in the south Atlantic: about 48 million years. Old floor in the west Pacific: about 165. The Red Sea's young floor: less than 2. Reykjavik: "crust", less than 2, followed by the line on its own record. San Antonio and the Black Sea have no measured age, and their cards are as they were. At every place the card is as it was with the ages off, and says nothing of the age in the past.
- **The story**, in the device pass, begun twice: with the visitor's own ages on, and with them and the plates view off. Both times steps 2 and 3 of the 8 have the key, the colors and the credit to the ages' source, no other step has any of them, no step has a switch, and the view is as it was when the story is left.
- **All eight passes**, run on the finished build, and all passed.
- **The device pass in all.** 864 views on 38 screens, and all fit. One view is new on each screen: Reykjavik pinned today with the ages on, the longest the note gets. Every other view's record is the same as before, the story's steps among them, which on phones are now measured with the key on the page. On a 360 by 640 phone the new view's card scrolls 8 px inside itself, as six other views there do.
- **Other engines.** WebKit reads the same age off the card as Chromium, to the word. Firefox has no WebGL 2 on this machine and shows the still picture.
- **Access**: 35 views audited, none with violations. **Speed**: the first visit is 2.19 MB against a budget of 2.5, and the picture of ages is still fetched only when asked for.
- **By eye and on the branch's preview**, on a phone size and a computer size: the card at four places, and the story's first five steps.

### What was not

- **A browser that really does blur what a page reads from a canvas**, such as one with fingerprinting protection turned up. The reader's answer to one is tested with a stand-in only.
- **Real devices**, and a geoscientist's read of the two steps as they now look.

### Left open

- **A place's line on its own record still counts maps older than its ground.** Reykjavik's ground begins today on this globe, and its card speaks of "the 20 million years on record". The strip under the timeline stopped showing those older readings when it was made to start where the ground begins; the line was not changed with it.

## Why cards for the four kinds of boundary

1 January 2027. The first of the spec's why cards, and with them its cross-section cards: ridge, trench, fault and collision.

### What a visitor gets

- **A card for each kind of boundary.** A drawing, then three short answers under the same three questions: what is this, why does it happen, how do we know. Each card lists the pages its sentences rest on.
- **A way in from the thing itself.** "Ridge", "Trench" and "Fault" in the plates view's key are now links, and each opens its card. The card's name is led by the line the globe draws that boundary in.
- **A collision's card**, which has no line on the globe to open it. It opens from "See also" on the trench's card, and from "More on collisions" at the step of India's story that says the crust has piled up into the Himalaya.
- **Links onward.** "See also" joins the cards to one another. The ridge's card can turn on the sea floor's ages, and the collision's can start the story of India's run into Asia.

### Decided on the way

- **The key's words open the cards, not a tap on a boundary.** The spec had a tap on a boundary in mind. A tap on the globe drops a pin, a boundary is a thin line under a finger, and a phone on its side aside, the key is always beside the lines it names. Chris agreed on the preview of the first card. The spec now says so.
- **A working first card, before the rest.** "Ridge" was built alone and put on a preview for Chris to judge the look, the length and the way in. The other three followed once he had.
- **Sea floor in a drawing is colored by its age**, with the colors the globe's own "Sea-floor age" uses. The ridge's floor is palest at the crest. The floor going down a trench is the darkest, because it is old floor that sinks. On the fault's drawing the two bands of age do not line up across the fault, which is the evidence the card's last answer names.
- **The fault is drawn from above.** A slice through a fault shows two blocks and a line. What a fault is for shows only from above: it joins two pieces of a ridge that do not line up, and only between the pieces do the two sides move opposite ways. The card says it is a view from above.
- **A collision is two continents, with no sea floor and so no age colors.** Its drawing shows the crust thickest under the mountains and sliced by faults, which is what "buckles and piles up" looks like.
- **Three questions, and the same three on every card**, as the spec lays out: one or two sentences, three or four, and one. A test holds each card to that shape and each sentence to a length a phone can show.
- **Each sentence was checked against a page that was opened and read**, and the card lists those pages: four of the U.S. Geological Survey's, two of NOAA's and one of Woods Hole's, and for the collision a seismic study of where India meets Tibet, the International Union of Geological Sciences' page on the rocks of Everest's summit, and a report of the height Nepal and China announced in 2020. Where a source leaves a question open, the card does not close it: the Survey's older page calls the origin of magma at a trench debated, and the card gives the account in its newer one, that water from the sinking plate helps the mantle above it melt.
- **"Fault" means what the key means by it.** The globe's single lines are the boundaries where plates slide past each other, and the card's first sentence says that is what it is about.
- **A link to evidence the globe can show.** The spec asks for "a link to the evidence layer or the source" on the last answer. Two cards have one. It is left out where the page cannot show the thing now, and always inside a story, which is told as written.

### What was checked

- **Tests.** 280 in all, nine of them new, in `site/tests/why.test.js`: the shape of every card, a source for every answer, the key's sign on a boundary's card, a way in to every card, what a card may offer to show and when, what a drawing is made of and says in words, the colors of its sea floor against the globe's own scale, the sheet, and the records below.
- **Every card on five screens**, a new check in the device pass: a 390 by 844 phone, a 320 by 568 phone, a phone on its side, a tablet and a 1280 by 720 computer. Each card opens on the screen and no wider than it, with its drawing inside the card, its labels 10.5 px or larger, inside the drawing and clear of each other, its three answers and its sources. The key's three words are 24 px to press, and closing a card hands the keyboard back to the word that opened it. The trench's card leads on to the collision's in the same sheet, the collision's starts India's story, and the ridge's turns the ages on and stops offering them once they show. India's story leads to the collision card at step 7, and the card opened there offers no way out of the story. A phone on its side has no key, so the story is its way to a card.
- **What the passes found, and what was done.** The first full run missed in three places once the key's words were links. On a wide screen a rule for the keys' other links made each word 96 px wide, and with the ages on the key took a second row and the globe lost 17 px. On a phone the link for the sea floor's ages, on the key's second row, reached up over the word above it. And the access audit found the words' own reach lying under the foot of the timeline, which takes presses of its own, so that only 16 px of each word could be pressed. The words are now as wide as themselves and stand in front of the timeline's foot, and the rows of the plates view's key stand 8 px apart.
- **What that gap costs.** In the plates view on a phone the globe is 8 px smaller: 203 px where it was 211 on a 360 by 640 phone. On the 320 by 568 phone, which already scrolls, turning the ages on now makes the page 23 px longer where it was 15.
- **All eight passes**, run again in full on the finished build, and all passed.
- **The device pass in all.** 864 views on 38 screens, and all fit. Against the record before, two screens changed: on 360 by 640 the card scrolls 8 or 9 px more inside itself in three plates views, and on 414 by 719 the smallest globe is 195 px where it was 198.
- **Access**: 37 views audited, a why card among them on a phone and a computer, and none with violations. **Taps** passed. **Speed**: the first visit is 2.19 MB against a budget of 2.5; the cards add no file. **Other engines**: WebKit draws the globe and passed its visit.
- **Each source page was opened** and its card's sentences read against it.
- **By eye and on the branch's preview**, on a phone size and a computer size: all four cards, and the link from one to another. Chris was shown the first card, on the preview and in a picture, and said it looks good.

### Corrected in review

Chris passed on three points about the Collision card from a review by another assistant of his, while the pull request was open. Each was checked against its source, and each held.

- **Everest's height.** The card said the Himalayas reach 8,854 m, the figure in the Survey's book of the 1990s. Nepal and China surveyed the summit again and announced 8,848.86 m together in December 2020. The card now says Everest stands 8,849 m high. The page the review pointed to, at Nepal's Department of Mines and Geology, could not be read from here, so the card rests on a report of the announcement.
- **"Neither goes under."** The card said that when two continents meet, neither goes under. That is the Survey's older, simpler account. Deep seismic profiles across the join show part of India's crust sliding a limited way beneath southern Tibet, where the crust is about twice the world's average thickness. The card now says the crust buckles and thickens and that part of India's crust slides a little way under. Its drawing says the same: the join is drawn as the heavier line, an arrow along it shows which way the lower edge goes, and the label under it reads "The crust buckles and thickens".
- **"Still rising by more than 1 cm a year."** That rate is the older book's, given for the whole range. Satellite positioning since puts Everest's own rise at about 2 mm a year, which is itself more than is expected for the range. The card now gives no rate. Its evidence is the limestone at Everest's summit, which holds fossils of sea animals and formed in a shallow sea.
- **A test holds the three**, so that none comes back: the height, the crust that slides under, and the absence of a rate.
- **The device pass was run again in full** on the corrected build. The other seven passes stand as run before the correction, which changes one card's words and one drawing.

### What was not

- **A geoscientist's read.** The cards are new explanatory text and drawings, and the spec asks for one. The methods page already says nothing on the site has had it.
- **A screen reader's reading of a card.** Each drawing carries its content in words for one, and the audit accepts the page; how a reader speaks it was not heard.
- **Real devices.**

### Still to come

- **The other cards in the spec's list**: five features, four times and three on the engine, each with its own way in. The five features followed the same day, below.
- **A card for a boundary in the view ahead of today.** The sketches of future ridges and trenches have their own key, whose words are not links yet.

## Why cards for five features

1 January 2027. The second group of the spec's why cards: hotspot chain, mountain belt, rift valley, island arc, and shallow sea on a continent. Nine of the sixteen cards in the spec's starting list are now built.

### What a visitor gets

- **Five more cards**, in the shape of the first four: a drawing, three short answers under the same three questions, the cards it leads on to, and the pages its sentences rest on.
- **A way in from a pinned place.** Where a place's own sentence says "It lay under a shallow sea.", the words "a shallow sea" are a link, and it opens the card. This is the first card a pin's readout leads to, which the spec asks for.
- **A way in from three stories**, at the step that tells of the thing: "More on rift valleys" where Pangaea's break begins, "More on shallow seas" where the sea covers San Antonio, and "More on mountain belts" where the Appalachians rise.
- **A way in from the boundaries' cards.** The trench's card leads on to island arcs, the ridge's to rift valleys, the collision's to mountain belts, and the island arc's to hotspot chains.
- **Links back to the globe.** Three of the five end in a story the globe can tell: the Appalachians rising, Pangaea breaking apart, and a sea across Texas.

### Decided on the way

- **A feature has no line on the globe and no word in a key**, so none of the five opens from the key. The words of the sea key ("Shallow sea") were considered as a link and set aside: the boundary cards showed what a link in a key costs in reach and in room on a phone, and the place's own sentence is nearer to the thing.
- **The link in the sentence is a button set as the sentence is.** It opens a sheet and leads nowhere, so it is a button; it takes the sentence's size and weight and a link's color and underline, so the card reads as it did. The link itself stays in the page while the words around it change, as they do at every step of time, so a press that began on it still lands on it and the keyboard stays where it was. It stands in its line as one piece, 26 px to press, with its 2 px of reach above and below taken back as margin so the line is no taller.
- **A hotspot chain's way in is the island arc's card**, two presses from the key. It is no boundary, no story tells of one, and the page knows nothing that says a pin stands on one. The two cards lead to each other because they are the two ways a line of volcanic islands is made, and a reader of one is likely to be asking about the other.
- **What is unsettled is said to be.** The Survey's page on hotspots carries its authors' later note that how deep hotspots begin and whether they stay put is debated. The card's account is the plain one, and its last sentence on why says that much is still argued over.
- **A mountain belt is drawn twice**, new and long after, because what the card has to say is in the difference: thick crust stands high, and 25 km of rock can be worn off it.
- **A rift is drawn as a continent stretched thin over rising mantle**, with its valley dropped between two faults. The card says that this globe draws a rift with the ridge's double line, which is how the plate model's rifts reach the page, and which East Africa shows in the plates view today.
- **The island arc's drawing is the trench's with sea floor on both sides**, and an island where the trench's has a volcano on a continent. The two cards say the same thing about water and melting, from the same page.
- **The shallow sea's drawing is the edge of a continent and its low middle**, with deep water over ocean floor and a thin sheet of the same sea over the continent's own ground. The card's three reasons are the three its source gives for North America 100 million years ago: low ground, no large ice caps, and shallower ocean basins.
- **Sea floor keeps the globe's colors for its age.** Under the hotspot chain it is one age and nearly one color, and the test that asked every drawing with sea floor for a long run of colors now asks for a long run only where the floor's age is the point.
- **Each sentence was checked against a page that was opened and read**: the Survey's pages on hotspots, on plate boundaries and on what goes on at a subduction zone, and the National Park Service's on mountain ranges raised by collisions, on Pangaea and on the seaway through North America, and the Edwards Aquifer Authority's on the limestone under San Antonio. Two evidence sentences were changed on reading: the mountain belt's now names the pieces of the Appalachians' belt on both sides of the Atlantic, which is what the page says, and the shallow sea's says the Edwards limestone began about 105 million years ago in south-central Texas.

### Corrected in review

Chris passed on one point about the Hotspot chain card from a review by another assistant of his, while the pull request was open. It was checked against its source, and it held.

- **"In the middle of a plate, away from its boundaries."** The card opened by saying where a hotspot chain lies. That is true of Hawaii and not of hotspots in general: the Survey's own page on hotspots says that most lie under plate interiors and that some occur near spreading boundaries, Iceland among them, and the Hawaiian Volcano Observatory's article that the review pointed to sets the two side by side, Iceland at a spreading boundary with a hot spot beneath it and Hawaii over one under the middle of a plate. The card now says how a chain is built, "a line of volcanoes built one after another as a plate moves over a long-lasting source of heat", names Hawaii in the middle of the Pacific plate, and says that other hotspots lie on or near a boundary, with Iceland standing where one lies under a ridge. The Observatory's article is among the card's sources.
- **Two things changed with it.** The card called the Hawaiian islands the best known, which no page it rests on says, and the words are gone. Its evidence gave the ages of "Kauai's rocks"; the Survey gives the ages of the oldest rocks exposed on each island, and the card now says "the oldest rocks seen on".
- **The card now leads on to the ridge's**, since it names a ridge. Its way in is unchanged.
- **The review's own wording was not used as it stood.** It spoke of "a long-lived source of magma", where the Survey's page speaks of a hot region that supplies heat, and the card's next answer is about that heat.

### What was checked

- **Tests.** 282 in all, one more than before, for the correction above. The card tests in `site/tests/why.test.js` were otherwise widened, not added to. They now hold nine cards to the shape of the first four, ask that every card can be reached, name the four story steps that lead to a card and the words in a place's sentence that do, and read the record below.
- **Every card on five screens**, in the device pass: a 390 by 844 phone, a 320 by 568 phone, a phone on its side, a tablet and a 1280 by 720 computer. On each, all nine cards were opened, eleven openings in all. Each opens on the screen and no wider than it, with its drawing inside the card, its labels 10.5 px or larger, inside the drawing and clear of each other, its three answers and its sources. The stories lead to their cards at step 2 of "Pangaea breaks apart", step 4 of "A sea across Texas" and step 7 of "Before Pangaea", and each story goes on after. From the rift's card the others were walked card to card in the same sheet, which is how a phone on its side, with no key, reaches the boundaries' cards. The words "a shallow sea" in San Antonio's sentence 90 million years ago open the card, closing it hands the keyboard back to them, and the card's own link starts the story of a sea across Texas.
- **What the passes found, and what was done.** All eight passed on the first full run, and the device pass's record still showed a cost. A button stands in a line of text as one piece, so the 2 px of reach given to the link above and below made its line 4 px taller: the card scrolled 4 px more inside itself on five screens, and the smallest globe was 4 px smaller on two. The reach is now taken back as margin. The device pass and the access pass were run again in full on that build.
- **The device pass in all.** 864 views on 38 screens, and all fit. Against the record on main, no screen's measurements changed.
- **Access**: 39 views audited, two more than before: a feature's card opened from a place's sentence, on a phone and a computer. None has violations. The place's card with the link in its sentence was already among the views.
- **After the correction in review**, the device pass was run in full once more, so its record holds the card as it now reads. 864 views on 38 screens all fit, no screen's measurements changed against main, and every card opened on the five screens; the hotspot's shows its two source pages and leads on to the island arc's card and the ridge's.
- **The other seven passes** stand as run before that correction, which changed the words of one card and added one link to it; six of them (speed, other engines, taps, postcard, motion, drawing) were run on the build before the margin, which differs by one more declaration. **Speed**: the first visit is 2.20 MB against a budget of 2.5, where it was 2.19; the cards add no file. **Other engines**: WebKit draws the globe and passed its visit.
- **The link while time runs.** With time running from 80 million years ago, the sentence changed 34 times in five seconds, and for as long as it said "a shallow sea" the link was the same element in the page.
- **Each source page was opened** and its card's sentences read against it.
- **By eye**, on a phone size and a computer size: all five cards, the link in the sentence, and East Africa in the plates view today, where the rift is drawn with the ridge's double line.

### What was not

- **A geoscientist's read**, as for the first four.
- **A screen reader's reading of a card or of the link in a place's sentence.** The audit accepts both; how a reader speaks them was not heard.
- **Real devices.**

### Still to come

- **The other cards in the spec's list**: four on times (why Pangaea formed, why it broke apart, why seas ran high in the Cretaceous, ice ages and sea level) and three on the engine (what moves the plates, why plates move at different speeds, why sea floor is young and continents are old).
- **More words in a place's sentence.** "An ice sheet" and "deep ocean" could open cards of their own once those are written.
- **A card for a boundary in the view ahead of today**, as before.
