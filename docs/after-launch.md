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
