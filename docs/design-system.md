# Design system

Drifting Plates looks like a relief model on a table: one bold object, lit like a thing you could pick up, with quiet paper around it. This file records the look and the voice so that a new screen matches the old ones. The tokens live in `site/src/styles.css`, and the globe's own colors in `pipeline/relief.py` and `site/src/globe/renderer.js`.

The direction, Relief model, was chosen on 22 December 2026 from three mock-ups. One thing is borrowed from the Map sheet direction: the line language below.

## Principles

1. **One bold thing.** The globe is the only loud element. Everything else is ink on paper.
2. **Certainty is drawn, not explained.** A line is solid where a position is known, dashed where it is approximate and dotted where it is inferred. The same three lines appear on the timeline and on a pin's trail.
3. **Color comes from the science.** Period colors follow the international geologic time scale. Land and sea take map tints. There is no brand gradient.
4. **Time is set in words.** "250 million years ago" is the largest type on the screen.
5. **Motion has weight.** A drag glides and settles. Time eases to where it was put. Nothing bounces, and nothing moves by itself after the first touch.

## Color

| Token | Value | Used for |
| --- | --- | --- |
| `--table` | `#DDE2E3` | The backdrop above the table's far edge |
| `--table-front` | `#CAD0D1` | The table in front of the globe |
| `--ink` | `#1B1D1E` | Text, borders, hard shadows, lines |
| `--ink-soft` | `#2E3437` | Secondary text |
| `--muted` | `#8F8A7C` | Placeholder text |
| `--paper` | `#FBFAF7` | Cards, tags, the trail's cord |
| `--pin` | `#E2522C` | The pin, the timeline handle, the one primary button |
| `--pin-dark` | `#B93A1A` | The pin's shaded side, error notes |
| `--link` | `#14586B` | Links and focus rings |
| `--land`, `--shallow`, `--deep` | `#E6DFCF`, `#8FCFC2`, `#1A6074` | Land, shallow sea and deep ocean in keys and strips |

The backdrop is two flat tones that meet behind the globe, like a table's far edge. The globe casts one soft shadow on it. There are no gradients elsewhere, no glass, and no starfield.

### The globe

- Land runs from `#C9D2B2` in the lowlands through `#E6DCBA` to `#F8F4EC` on the highest ground.
- Sea floor runs from `#A9DCD0` on the shelves to `#1A6074` on the deep plains and `#124F62` in the trenches, so ridges and trenches show through the water. The tint follows depth, pushed lighter on a rise and darker in a deep by 1.2 times how far the spot stands from the floor around it, and the floor is shaded from the grid nearly as it comes. In the past, floor that still exists keeps these shapes, laid over the depth the old maps give it.
- Lost sea floor, which has since sunk into the mantle, is one plain tone, `#1E6477`.
- Relief is shaded as if lit from the north-west, the convention on printed relief maps, and stretched about 34 times on land so that it reads.
- One studio light from the upper left gives the water a small highlight. The light stays put as the globe turns.
- Before 540 million years ago the relief gives way to flat tones, because only the blocks are known.
- Ahead of today the model gives way to a drawing. The scenarios say where continents go and nothing about shores or mountains, so the globe stops showing any: paper land `#FBFAF7`, pencil `#2A2D2F`, and a plain sea wash `#CADBDF`. The ball's own shading stays; the water's highlight goes.
- The equator and latitude circles every 30° are drawn unless the visitor turns them off; both poles are always marked. Longitude lines are not drawn: before about 180 million years ago east-west position is inferred, and a grid would suggest it is known.

### Geologic periods

Names, boundaries and colors follow the International Chronostratigraphic Chart, version 2024/12. The list is in `site/src/time.js`.

## Type

| Role | Face | Setting |
| --- | --- | --- |
| Time, card titles, the wordmark | Bricolage Grotesque | Weight 800, tight tracking, line height near 1 |
| Everything else | Instrument Sans | Weights 500 to 700, 12 to 16.5 px |

Both are open fonts, shipped with the site. Nothing is set in capitals, and no label sits above a heading.

## Line language

| Line | Means | Where |
| --- | --- | --- |
| Solid | Known | The last 180 million years, for which sea floor survives |
| Dashed | Approximate | 180 to 540 million years ago: latitude from rock magnetism, east-west position inferred |
| Dotted | Inferred | Before 540 million years ago: sparse evidence, and models differ |

A pin's trail is a pale cord with an ink edge. The part between today and the shown time is drawn at full strength and the rest at half. A bead in a period's color sits where the trail enters that period.

The three line styles are for the past. A scenario is not a degree of knowing, so the future has its own mark: thin pencil. A pin's path ahead is a thin dashed ink line, not a cord, and the timeline's future is thin lines, with the picked branch in ink.

## Parts

- **The name and its line.** The name is set in the display face. It is the logo; the header carries no other mark. Under it, one line says what the site is: "How the continents moved, and where they may go next." The line is 13 px, in soft ink, on two balanced lines. On a screen 860 px or wider it always shows. On a smaller one it shows while the globe is at today and steps aside once time moves. The time in words grows to two lines at that same moment, so the globe keeps its size.
- **The time, and the way to jump through it.** The time in words is the largest type on the screen and is itself a button. A small round mark with a chevron hangs beside its last word, in the buttons' own paper, ink border and hard shadow, and says it can be pressed. It opens a sheet of named moments, listed from just ahead of today back into the past. Each row is the moment's name in the display face, then one sentence that begins with its time. Stories come first in the list, each with "A story in eight steps." where a moment has its time, and a heavier rule sets them off from the moments. The row for where time rests now carries the timeline's handle, small, before its name.
- **Back to today, with no place pinned.** A pinned place's card has a "Back to today" button, and a story has its own way out. With neither, the card is asking for a place and offers no way back, so the time does: a link, "Back to today", wherever time is not today. On a phone it sits over the period's name, beside the first line of the time, where the header has room to spare. On a computer it sits at the end of the period's line, over the card's right edge. A phone held on its side has no room beside the time, so there the same link sits on the stage, under "Plates view". Wherever it is, it is placed over the layout, not in it, so nothing else on the page moves when it comes and goes. It does what the card's button does, a run of two and a half seconds, or a cut where the device asks for less motion.
- **Pick one for me.** A visitor with no place in mind has a link on the card that asks for one, on the label's own row, across from "City, town or country": "Pick one for me". It pins a place drawn on the device from about 840, capitals and the seats of states and provinces, spread over the world so that no country takes one draw in ten, and the globe turns to it. No run sets off, and time stays where it is. The next one is never from the same part of the world or the same plate. The link is a line of text 24 px tall in a row no taller than the label, so the card and the globe are the size they were; "Show me a story" above it is 40 px tall, and the two meet without overlapping when the line between them is hidden. It is not in the card's last line, where it took a second line from the globe on every phone.
- **The moments a place's card names.** At today the note under a pinned place's sentence says when it was last under the sea and whether an ice sheet ever covered it. Where it names such a moment, the words that name it are a link to it: "about 15 million years ago", "An ice sheet covered it". Pressed, time runs there in two and a half seconds, as it does to a named moment, or cuts where the device asks for less motion, and the card then says of that time what the link said: "It lay under an ice sheet." The links are the note's own words, letter for letter, in the page's link color, so the card is laid out exactly as it was. Each is a real link whose address is that moment, so a new tab opened from one shows it. A moment older than the ground the plate model follows stays plain words.
- **A place's own story.** Where a pinned place's record has a story to tell, its name on the card is the way in: the name in the page's link color, underlined, with a small open book after it, 14 px and in the same color. The book is tied to the name's last word and never starts a line of its own, and the head of the card keeps its height. Name and book are a run of text that acts as a button, because a button would be laid out as one box and a long name would stop wrapping. The book is the one icon on the card: Chris found the underlined name alone too easy to miss. The story plays in the story player like a written one, with the place's own pin kept and its title in the head: "Lagos through time", or the name alone, or "This place through time" where the name is long. It has three to seven steps, from as far back as the place can be followed to today, and its last button says "Done". Each step's line of sources names one dataset or two. With a place pinned, the story is also the first row in the list of stories. A place whose record is too short has a plain name and no row.
- **How fast, and how far.** With a place pinned, one more line sits under the sentence about land and sea, in the note's size and soft ink. At today: "It is moving about 1 cm a year over the mantle. It has traveled about 6,500 km in 180 million years." At a time in the past, the speed alone: "It was then moving about 6 cm a year over the mantle." There is no distance in the past, because the line above it there gives a change in latitude, which is measured against the spin axis, and the two can contradict each other. At today it is two sentences so that a card short of room can drop the second, and then the first. The page measures that itself: it shows the most that fits without the card running past its box, where its buttons would be out of sight, or the page running past the screen. No rule by the size of the screen is used. The layout changes in steps as a screen gets shorter, and every place's sentences wrap differently. The first sentence always names what the speed is measured against. The line is absent ahead of today, before 180 million years ago, where the place's ground did not yet exist, and in the plates view. It never shows a dash or a zero in place of a number it does not have.
- **A story's step.** While a guided story runs, the card shows one step in place of the place form or the pinned place. Its head is the pinned card's: the story's name in small bold type, "Step 4 of 8" in soft ink, and a link at the right. The step's words are the size of the place's sentence, with one source under them as a link. Back is a paper button and Next is the orange one; Next keeps its place from step to step, and on the last step it carries the story's own offer. Taken, that offer goes on with the story's place still pinned, if it had one; "Leave story" puts back the pin the visitor had. No step is longer than 140 characters, four lines on a small phone, so the card does not squeeze the globe the step is about. If time is moved off the step by hand, the words give way to one line and a button back, so the card never describes a globe that is not showing. On a short phone the keys under the timeline step aside while a story runs, so a step shown in the plates view says in its own words how a ridge or a trench is drawn: "the double lines", "the toothed lines". The row of scenario buttons steps aside there too; a step ahead of today opens with its scenario's name.
- **The link at the top right of the card.** It always changes what the card is for: "Show me a story" beside "Pick a place", "Remove pin" beside a pinned place, "Leave story" beside a story's name. "Remove pin" is the pair of the form's "Drop a pin": it leaves nothing selected and brings the form back. On a touch screen it does not put the cursor in the text box, since the keyboard coming up would say another place has to be typed. "Show me a story" opens the moments sheet under the name "Pick a story", with the stories in it and no moments.
- **The reading pages.** About and Methods are one sheet of paper on the table: the card's paper, 1 px ink border, 3 px corners and hard shadow, at most 47 rem wide, with lines of text held to about 38 em. The site's name sits at the top left in the display face and is the way back to the globe; three plain links beside it name the globe and the two pages, and the page a reader is on is in ink with no underline. The page's title is the display face at its largest, the line under it in soft ink. A part begins with a 2 px ink rule and a display heading; a smaller part with a bold line in the text face. A source is named under the paragraph it supports, small, in soft ink: "From the U.S. Geological Survey." Tokens are shared with the globe's page through `site/src/tokens.css`.
- **The not-found page.** The same sheet on the same table, with the site's name and the three pages above it, one line saying there is no page at this address, and the main button: "Open the globe". It carries its own few styles and starts every address at the site's root, because the host shows it for any address in any folder. It names no error number.
- **The picture for shared links.** One picture, 1200 by 630, for every link to the site: the table in its two tones, the name in the display face at 92 px over the site's line, and the site's own globe at 250 million years ago, whole, with its axis pins and shadow. A small square in the Triassic's color labels it "Pangaea, 250 million years ago", as the timeline labels a period. `site/mark/share.py` draws it from the built site, so the globe in it is never a drawing of the globe.
- **The pictures for links from Share.** The picture for shared links, 348 times over: the same table, name and line, with the globe of another time in Pangaea's place and nothing else changed. No time and no place is written on one, because its globe is only near the link's time and only on the place's side; the link's title carries both. A picture of a time ahead of today has the scenario caveat where Pangaea's label was, at 27 px in two lines broken at its comma: "One of four published scenarios, / not a forecast." Every globe is the same size and in the same place, whatever its time.
- **The postcard.** A picture of one place and time, 1200 by 630, drawn in the visitor's browser by `site/src/postcard.js`. The table in its two tones, with its far edge two thirds of the way down. At the left the page's own globe, 548 across, with its shadow on the table. At the right a card: the page's paper, a 1.5 px ink border, 5 px corners and a 6 px hard shadow, tilted a degree and a half like the paper tags on the globe. On the card, top to bottom: the name at 21 px with the mark at the right; the title in the display face, 70 px where the words allow and stepping down to 30; the place's region in soft ink; the time in the pin's dark red at 31 px, or a period's name beside a square of its color; the sentence at 21 px; a caveat, smaller, in soft ink. At the foot a strip in the timeline's own colors with this moment marked by a tick with a head, a line of key in soft ink, and the site's address in bold at the right. A title may run to two lines at 54 px and above and three below, breaks at spaces and after hyphens, and never ends on one short word. Type steps down before anything is cut.
- **Share this view.** The Share link opens a sheet like the others. Under its heading, one line says what the link does. Then the postcard as it will be saved, in a 1 px ink frame, on the table's two tones while it is being drawn. Then two buttons of equal width, 48 px tall: the link in the main button's color, and "Save image" in paper. A line of status in the pin's dark red follows an action. On a short screen the postcard is shown smaller so that the sheet never scrolls.
- **How sure, as rows.** On the methods page each stretch of time is a row led by the very line the timeline draws under it: solid, dashed, dotted, and a small fork for the future. The line is the key, so the page needs no separate legend.
- **The foot of a page.** Two links in small soft type: "A project by Chris Zoller", to the About page, and "How we know, and how this was made". On the globe's page it is the second line of the credits and leaves a phone under 830 points tall; the Sources sheet opens with the same two links and ends with the site's terms. Every link in a foot is underlined, since small type gives color alone too little to go on.
- **Share.** A plain link in the header, beside Sources. On a phone or tablet it opens the device's share sheet; elsewhere it copies the link and says so.
- **The mark.** A globe parting along a stepped mid-ocean ridge, with new crust in the pin's color showing in the gap. It is for the square places the name cannot fit: the browser tab and a phone's home screen. The tab drawing has no outlines, and every edge of it falls on a 16-pixel grid. The home-screen drawing has ink outlines and stands on the table with its shadow, as the globe does. `site/mark/make.py` draws both.

![The mark: a teal globe parted by a stepped orange ridge, outlined in ink](img/mark.svg)

![The header on a phone: on arrival with the line under the name, and 250 million years back with the line folded away](img/masthead.webp)

- **Card.** Paper, a 1 px ink border, corners of 3 px, and a hard shadow 3 px straight down. No soft shadows.
- **Buttons.** The same border and hard shadow. One primary button per view, in the pin's color set a shade lighter (`#e55a32`), so that ink on it has the contrast a button's words need, 4.7 to 1. A pressed button drops 2 px onto its shadow.
- **Tags.** Small paper labels on the globe, tilted a few degrees, as on a museum model.
- **Timeline.** A bar of period colors, the certainty line under it, and a handle that looks like the pin. Where the bar is about 860 px wide or more, each period's name is written on its own color, in ink or paper, whichever reads better. The Quaternary's stretch is too short for a name. A narrower bar is a slim pill with no names, because a bar with only two or three names on it would read as a mistake.
- **Sea strip.** With a pin placed, a 12 px band under the certainty line shows that place's history from the oldest map to today, in the map's own tints: land `#E9DFBD`, shallow sea `#9FD6CA`, deep ocean `--deep`, ice sheet white. "Near the shoreline" is land and shallow sea in diagonal stripes, because the maps cannot say which. Stretches with no record are hatched on paper. The band has an ink border, like every other printed piece.
- **The past on the globe.** Old land, sea and ice use the relief's own tints, so the past and today are one object. The past is softer, because the maps are. Ice sheets are near-white with a trace of the ground's shape. The fill between plates carries no relief shading. Vanished ocean floor is one plain tone.
- **Latitude lines.** The equator and the circles at 30° and 60° are drawn in the link blue over light ground and in paper over dark, never in ink, so a circle of latitude cannot pass for a border. The equator is the heavier one. Their width is set in screen pixels (0.75, and 1.15 for the equator), not the display's own, so they are the same weight on any screen: at one pixel of the display they were hairlines on a dense screen and hard to see, and at 1.2 they were heavy enough to spoil the model's clean look. A control beside the outlines one turns them off, for anyone who wants the globe bare.
- **Today's outlines.** Coasts and borders of today, a pixel wide at any zoom: ink on light ground, paper on dark. Coasts at half strength, borders at two fifths, so they read as marks on the model and not as part of it. The controls for outlines and latitude lines are plain links at the foot of the globe's stage: together at the left corner on a wide screen, one in each bottom corner on a narrow one, where the round globe leaves room.
- **The plates view.** One switch, a paper button in the corner of the stage that turns ink while the view is on. The terrain fades to a pale cast of itself, shading kept, and each plate takes one of seven light tints (`PLATE_TINTS` in `site/src/globe/platemap.js`); the tints carry no meaning. Boundaries are ink, by shape: a double line for a ridge or rift, a line with teeth for a trench, teeth toward the plate that rides over, a single line for a fault or anything else. They follow the line language: solid, dashed, dotted. A streak is the path a spot took over the last 10 million years: faint tail, strong head, a dot on the head. A key under the timeline shows the symbols while the view is on.
- **Axis pins.** A short ink stem stands out of each pole, 11% of the globe's radius, with a small dark ball on its end, lit from the upper left like the pin. The ball is what makes it an object: end on, the stem shortens to nothing and the ball sits on the pole. From the usual tilt one pin shows, at the nearer pole; the far pole's shows only when that pole is just round the edge. The marks over the globe fade at the stage's edge only while the globe is zoomed in, so at rest the pin stands whole in the room the globe leaves.
- **Zoomed in.** The globe grows past its place on the page. It fades out over the last few percent of that place and is never cut in a straight line. At its resting size it does not reach the fade. The keyboard focus ring is drawn on the stage, so the fade cannot hide it.
- **Keys.** The sea strip's key lists only the states the pinned place has been in. It and the certainty line's key share one row where there is room, and stack on a phone. The playback speed sits at the end of the certainty key.
- **Period tag.** A small paper tag names the period under a mouse pointer, or under a finger while it is on the timeline, with the years it ran. It appears at once and stands clear of a fingertip.
- **Period chip.** A square chip in the period's color sits beside the period's name under the time, so the name and its stretch of the timeline are tied together on any screen.
- **Period note.** Two or three plain sentences on what lived in the period and what the world was like, with one link to read more. On a screen at least 860 px wide and 800 px tall it sits under the period's name, like the label beside a museum case, and the name is plain text. On any other screen the name is a link that opens the note as a paper card. The note fades out while time is moving and returns when time rests.
- **Notices.** A paper strip at the foot of the globe, tilted one degree. Most go after about four seconds. The one at the fork stays for as long as time rests there, because it is the one thing that says why time stopped; it stands a little higher, clear of the controls at the foot of the globe, and goes when a scenario is picked, time moves, or it is tapped. A notice never lies across the controls at the foot of the globe. On a screen with room to spare, where the Plates view button and the two links share that foot, every notice stands above them. On a small screen a passing notice lies low, to cover as little of the globe as it can, and the two links under it step aside until it has gone or is tapped away. A named moment's line stays 8 seconds, since it is two sentences to read while looking.
- **The fork.** The timeline's last stretch is the future: one ink line from today to the fork, then four thin branches, each as long as its scenario runs, ending in a tick. The picked branch is in ink and the handle rides it. The word "Future" sits under it where the certainty line would be. On a phone the future has 23% of the bar, on a wide screen 17%.
- **Scenario buttons.** Four paper buttons under the timeline, shown only ahead of today, in the order the scenarios' authors list them. The picked one is ink. A run from today always stops at the fork, and the row nudges twice: the fork is where a scenario is picked and the one place a pick is changed before time runs on. A tap on any of the four there sets time off along it. No scenario is picked for the visitor.
- **The future on the globe.** A pencil sketch: today's land on the scenarios' blocks, a pencil coast about a pixel wide, borders at a third strength, and straight, even hatching at about a quarter strength, a set of strokes per block that turns with it. Where blocks overlap the strokes cross and the paper darkens. A lighter line marks where a block was cut from its neighbor, and a pencil ring runs round the ball. The sketch comes in over the first three million years. No waver or texture is added by formula.
- **Face the land.** Ahead of today a link under the timeline, beside "About the scenarios", turns the globe to the view with the most land in it. It turns ink while the land is out of sight. It is not at the globe, because every corner of the globe is taken.
- **The plates view ahead of today.** The same switch, in the same corner. It draws the ridges and trenches the scenarios' authors sketched, in ink: a ridge as the double line it is in the past, a trench as a single line, with no teeth because the files give no side. The sketch's own pencil drops to two fifths strength under them. One sketch gives way to the next over three million years.
- **Scenario note.** Where the past shows the period's chip, name and note, the future shows the scenario's name, a hatched chip, and two sentences on what the scenario assumes, ending "One of four published scenarios, not a forecast." On a phone the chip is dropped and a long name takes two lines, so the time keeps to two. "More" under it opens the scenario's card.
- **Four futures.** A sheet like Sources: one page to scroll, no tabs. At the top the four are told apart in one line each, by which ocean closes. Each card has the same four small headings, It assumes, What would have to happen, Where it ends, Where it comes from, and one button that puts the scenario on the globe. The steps are numbered because they are a sequence. Reading the sheet never changes the globe.

## Layout

- **Phone, upright.** Header, time, globe, card, timeline, foot, in one column. The globe takes whatever height is left, and never less than 170 px.
- **One screen.** Nothing is reached by scrolling the page. On a phone at least 600 px tall, a view too tall for the screen is fitted in two steps. First each part gives a little: under 740 px the gaps and the card's margins close up, the globe's floor drops from 180 to 170 px, the line under the name goes once a place is pinned, the card's opening line goes once time has moved, and ahead of today the strip of a place's past goes; under 700 px the time in words is set at 30 px. Then, if a view is still too tall, the card gives the rest: it keeps its place and scrolls inside itself, so the timeline never leaves the screen. While the place box is being typed in, the page grows instead, so the list of matches is not boxed in. A phone under 600 px tall is too small for one screen, and there the page scrolls.
- **Phone on its side, and screens 860 px or wider.** The card docks at the left and the globe takes the rest. The timeline runs across the bottom. The card takes the height it needs and scrolls inside itself before it would push the timeline off the screen.
- **A wide window that is not tall**, as on most laptops. Under 800 px of height the line under the name steps aside once time moves and the time in words is set at 48 px, not 56; under 700 px it is 42 px; under 640 px the foot of the page steps aside. The period's note sits under its name only from 800 px up.
- A button is at least 40 px tall, and so are the links in the header and at the top right of the card. A link set on the globe's stage or in a line of the page is smaller where a taller one would take room from the globe, and never under 24 px, the least the accessibility guidelines allow for a target: the period's name, the links on the stage and "Speed" under the timeline are 32 px, "Back to today" is 28 px, and "Pick one for me" 24 px. A pinned place's name with its book, where they are the way in to its story, is 38 px tall to press and never under 24 px wide, and takes no height from the card. None overlaps another. Every control works by touch alone or by keyboard alone.
- **The globe by keyboard.** With the globe in focus the arrow keys turn it, by less the nearer it is, plus and minus zoom it, and Enter drops a pin at its middle. Elsewhere the arrow keys move time and Space plays and stops. The focus ring is drawn on the stage, not the globe, so the globe's faded edge cannot hide it.

## Motion

- The globe turns slowly until the first touch, then never again by itself.
- A released drag glides for about a quarter of a second.
- Time eases toward where the timeline was set, over about a tenth of a second.
- The first run carries a place picked by name back 250 million years in 8 seconds, with the camera following. A tap on the globe only drops a pin: time waits and the globe does not turn, because a tap is often a way of looking for a place. Its card offers the run.
- Every run back from today rests at 250 million years ago, at Pangaea, and the next one goes on.
- Playback has three speeds, slow, normal and fast, on one button. Normal is the pace of the first run.
- A run stops at today whichever way time is going, and a run from today stops at the fork, every time. A tap on a scenario at the fork sets time running along that branch; so does the play button, along the one already picked.
- From today to the fork a run goes no faster than 10 million years a second, so the change from model to sketch can be seen.
- A change of scenario is a glide of 0.45 seconds, each block from its old place to its new one.
- A jump to a named moment takes 2.5 seconds however far it is, and does not rest at today, the fork or Pangaea on the way. With no pin placed, the globe turns to where the moment happened; with a pin, it keeps to the pin. The moment's line then stays for 8 seconds.
- A story's step takes 4 seconds however far it is, and does not rest on the way. The globe turns to the step's place more slowly than it flies to a place just picked, over about two seconds, so the turn can be watched. The step's words change at once, to be read while it happens. During a story the globe does not swing to a pin. A step may turn the plates view on; the view goes back to how the visitor had it afterwards. A step ahead of today that shows another scenario than the one on the globe goes by way of the fork: back to it in a little over a second, then down the other branch in the usual four. The globe turns to wherever that scenario gathers the most land. A story picks no scenario for the visitor: back at today it hands their own pick back, or none. A story about one place pins that place while it runs, so the strip under the timeline is the place's own, and puts the visitor's pin back afterwards, or none.
- On a run ahead of today with no pin, the globe comes round, slowly, to face the land once it has drifted out of sight.
- With reduced motion set, camera moves, the first run, a jump to a named moment, a story's step, a run set off by picking a scenario and a change of scenario become cuts, and the globe does not turn by itself.
- That setting is not always the visitor's own: a work computer is often set that way for everyone. So where a device asks for less motion, and only there, a control sits in the stage's top right corner: "Motion: off", and on a wide screen "Motion: off, as your device asks". Pressing it turns motion on and it reads "Motion: on"; pressing again turns it off. It is one of the stage's small link controls, like "Outlines: on", and takes no room from the page. The choice lasts for the visit. It is kept in the page and nowhere in the browser, because the About page promises that the site stores nothing there. A device that asks for nothing never sees the control.

## Voice

Short sentences, plain words, one person talking. It says what it does not know.

| Moment | The site says |
| --- | --- |
| What the site is, under its name | "How the continents moved, and where they may go next." |
| Arriving at a named moment | "Seas stand high. A shallow sea runs through the middle of North America, from the Gulf of Mexico to the Arctic." |
| A step of a story | "Next, South America and Africa. They come apart like a zipper: the southern tips part first, and the gap works its way north." |
| Time moved off a story's step | "You have moved away from step 4." |
| A story's step ahead of today | "Aurica: the Atlantic and the Pacific would both close, and a new ocean would open through Asia. Australia would end up in the middle." Always "would", never "will" |
| A link copied | "Link copied." With a pin placed by device location: "Link copied. Your location is not in it." |
| A pin in the past | "250 million years ago, San Antonio sat about 4° north of the equator, in the tropics." |
| What changed | "It has since moved 25° north." |
| Middle ages of the record | "Its latitude is known from rock magnetism; how far east or west it sat is inferred." |
| The deep past | "Positions this old are inferred from sparse evidence." |
| Young crust | "This ground did not exist yet." |
| Ahead of today | "250 million years ahead, in the Aurica scenario, Miami would sit about 8° north of the equator, in the tropics." |
| Ahead of today, under it | "That is 18° south of where it is today. A published scenario, not a forecast." |
| Before a scenario is picked | "20 million years ahead, on the path three of the four scenarios share, ..." |
| A place no block carries | "The scenarios do not say where Honolulu goes." |
| Next steps on the card | "Into the past" and "Into the future" at today; "Go further back" or "Go further ahead", and "Back to today", once time has moved |
| Beside the time, with no place pinned | "Back to today", once time has moved |
| At Pangaea, with no pin | "Most of the world's land is one continent here: Pangaea. Play on to go further back." |
| At the fork | "Four scenarios part here. Pick one to go on." |
| At the fork, with one picked before | "Four scenarios part here. Pick one, or play on with Aurica." |
| A tap on lost sea floor | "That sea floor has since sunk into the mantle. Tap ground that still exists today." |
| No match in search | "No place by that name is in the list. Try a larger town nearby, or tap the globe." |
| Across from the form's label | "Pick one for me" |
| Links in a pinned place's note, at today | "about 15 million years ago" and "An ice sheet covered it": the note's own words |
| What a screen reader hears for them | "about 15 million years ago: go to that time" and "An ice sheet covered it: go to the last time it did" |
| A pinned place's name, to a screen reader, where it has a story | "Lagos: its story, in seven steps" |
| The first step of a place's own story | "Start 1 billion years ago, as far back as this globe goes. Sparse evidence puts Lagos about 53° south of the equator." or "Start 420 million years ago, as far back as the model follows this ground. London is about 23° south of the equator." |
| A step in the middle | "425 million years ago Lagos is about 87° south of the equator, inside today's Antarctic Circle. On this globe it is never farther south." |
| Its last step | "Today Lagos is about 6° north of the equator. It has traveled about 3,600 km over the mantle in 180 million years." |
| Under a step | "Source: Cao and others, 2024." or, where a sentence rests on two, "Sources: National Park Service; Cao and others, 2024." |
| Its row in the list of stories | "Lagos through time", and under it "A story in seven steps. Where it has been, written from its own record." |
| A place picked for the visitor, to a screen reader | "Picked for you: Perth, Western Australia, Australia." and then where it is, as for any pin |
| Loading | "Loading the plates" |

Never: exclamation marks, "explore the wonders of", emoji, "250 Ma" in place of "250 million years ago", a number for east-west position in the past, or "will" about the future: a scenario says where a place would be.

## What it must not become

A dark space dashboard, a kit of identical rounded cards with soft shadows, a cream page with a serif headline, a near-black page with one acid accent, or a landing page that stands between the visitor and the globe. The spec's "A character of its own" section gives the full list.
