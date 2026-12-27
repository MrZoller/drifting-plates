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
