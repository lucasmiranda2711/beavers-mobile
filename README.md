# Beaver's Mobile
![Foundry Core Compatible Version](https://img.shields.io/endpoint?url=https%3A%2F%2Ffoundryshields.com%2Fversion%3Fstyle%3Dflat%26url%3Dhttps%3A%2F%2Fgithub.com%2FAngryBeaver%2Fbeavers-mobile%2Freleases%2Flatest%2Fdownload%2Fmodule.json)
![Foundry System](https://img.shields.io/endpoint?url=https%3A%2F%2Ffoundryshields.com%2Fsystem%3FnameType%3Draw%26showVersion%3D1%26style%3Dflat%26url%3Dhttps%3A%2F%2Fgithub.com%2FAngryBeaver%2Fbeavers-mobile%2Freleases%2Flatest%2Fdownload%2Fmodule.json)
![Latest Release Download Count](https://img.shields.io/github/downloads/AngryBeaver/beavers-mobile/total?color=bright-green)

Beaver's Mobile is a **fork of [AngryBeaver/beavers-mobile](https://github.com/AngryBeaver/beavers-mobile)** built 100%
for tabletop play on a phone. It hides the map and Foundry's interface chrome, and makes character sheets easy to read
at the table. **This fork is 100% generated with AI.**

The **dnd5e character sheet in a mobile edition**: one column, as wide as a phone.

dnd5e's character sheet needs a window of at least 800px. A phone has 360 to 430. This module adds a second
character sheet that is dnd5e's own sheet (same data, same buttons, same rolls) laid out for that width:

- **Full screen** on a phone, a 400px window everywhere else.
- **One column** that scrolls as a whole: character card (portrait beside armor class, initiative, speed, hit points,
  hit dice), ability scores, favorites, then skills, saving throws and traits.
- **Quick actions** in one row at the top of the column, on every tab: hit points down and up (tap for 1, hold for 5),
  roll initiative, and — while the character is dying — roll death saves. The rolls are dnd5e's own.
- **Hit points at a glance**: the HP readout and the card's HP field take the character's state — green when healthy,
  amber when wounded, red when critical — and pulse gold whenever the value changes, so a hit or a heal is felt.
- **Death saves always in sight**: on the details tab the death tray is a normal row of the character card instead of
  a drawer hanging below it.
- **Back to the top**: a button appears over the tab bar once the column is scrolled, and takes you back up.
- **Swipe between tabs**: swipe left or right on the sheet to move to the next or previous tab.
- **Tabs along the bottom**, under your thumb, instead of outside the window's right edge. The bar stays pinned
  while the sheet scrolls, slides sideways when the tabs do not fit, and the sheet reopens on the tab you last used.
  The active tab reads as a gold pill with an underline, and each tab remembers where you scrolled to, so switching
  away and back lands where you left off.
- Inventory, features, spells and effects use the full width. dnd5e's item lists drop columns by themselves when
  they are narrow.
- **Focus mode** for in-person play: hides the map, the sidebars and every other interface element, keeping only the mobile sheet on screen. Toggle it from the floating bar, or in *Game Settings -> Module Settings -> Hide Foundry UI* (on phones only, always, or never). The map stays rendered in the background but is paused — it stops animating while hidden, which saves battery — and is just invisible.
- **Floating bar** on phones: big buttons to open/close the sheet, show/hide the map, and change the
  character. While the sheet is open the bar folds away to a small handle after a few idle seconds, so it never
  covers the ficha during play; tap the handle to bring the buttons back.
- **Screen stays awake**: while the phone is at the table (a phone sheet or focus mode) the screen is kept on.
- **Character picker**: when the user has no character assigned — e.g. the gamemaster profile, or a new player — tapping the bar's picker button opens a list of the characters on the table. Each entry shows the portrait, the name, the level and the hit points, and the list can be searched by name. The pinned character comes first, then the user's own character, then the rest by name; the gamemaster also sees NPCs, marked as such (an NPC opens in dnd5e's desktop sheet — a mobile NPC edition does not exist yet). Tapping one remembers it per device and opens its sheet. A button at the bottom of the picker goes back to the user's assigned character.
- **Text size**: small, normal or large, in *Game Settings -> Module Settings -> Sheet text size*, for reading at the
  table. Stored per device.
- **No hotbar**: the hotbar is hidden on phones and in focus mode — the phone is for the ficha, not for tokens.
- **Touch polish**: 44px tab targets, safe-area padding, momentum scrolling and hidden scrollbars.
- **Quiet phone**: Foundry's "minimum screen resolution" nag is swallowed on phones (every other notification still
  passes through), and the OS "reduce motion" setting is honoured — the module's animations and smooth scrolls drop.

## How it works

- **On a phone** (a screen up to 600px wide) every character opens in the mobile sheet, and the character assigned
  to your user opens right after login. Nothing is changed on the actor: the same character opens in its normal
  sheet on a desktop at the same time.
- **Per device** you can change that in *Game Settings -> Module Settings -> Character sheet on this device*:
  on phones only (default), always, or never.
- **Per character** the sheet is also in Foundry's sheet configuration as *Mobile Character Sheet*, for any device.

The size of the mobile sheet is never stored, so it does not change the size your desktop sheet opens in.

Foundry has no deep links: there is no URL that opens a specific sheet or tab. To get a phone into the game, open
the server address — a QR code pointing at it, generated with any QR tool, is the usual trick — log in, and the
module opens the assigned character's sheet by itself.

## Focus mode and the floating bar

For in-person play, the phone only needs to show the sheet — the map lives on the table screen. The floating bar appears on phones with three buttons, and folds away to a handle while the sheet is open so it stays out of the way:

- **Ficha** (Sheet): opens or closes the character assigned to your user (or the one chosen in the picker), always in the mobile sheet.
- **Mapa** (Map): hides the canvas and interface chrome, so the phone shows nothing but the ficha. The map stays
  rendered in the background but paused — it stops animating while hidden, which saves battery — just invisible. The
  hotbar is hidden in this mode too.
- **Trocar personagem** (Change character): opens the character picker, a full-screen list of the characters on the
  table (portrait, name, level, hit points) with a search field. The pinned character comes first, then your own,
  then the rest by name; the gamemaster also sees NPCs, marked as such. Tap one and it opens and is remembered on
  this device; tap again to swap. At the bottom of the picker there is a button back to the character assigned to
  your user, e.g. your own character at the table.

The character picker also opens automatically at login on phones and in focus mode when no character is assigned to
the user (e.g. the gamemaster profile) — previously the sheet was simply unopenable. The pinned choice is stored
per device and is cleared when the character is deleted.

The Map toggle is stored per device and persists across reloads. **Hide Foundry UI** is also in *Game Settings ->
Module Settings*, with the same auto / always / never choices as *Character sheet on this device*.

## Compatibility

- Foundry v13 and v14.
- dnd5e 5.x and 6.x, checked against 5.3.3, 6.0.5 and 6.1.2. Both versions build the character sheet from the same parts
  and class names, the module relies on nothing else.

Only the character sheet has a mobile edition. NPC, vehicle, group and item sheets stay as dnd5e makes them; the
gamemaster's picker can open an NPC, but it opens in the desktop sheet.

Version 3 is a new module: the virtual gamepad, targeting without canvas, hiding the canvas and blocking item
drags of version 2 are gone. For in-person play with the map on a table screen see
[Beaver's Mobile Pawn](https://github.com/AngryBeaver/beavers-mobile-pawn), it shows whatever sheet the character
opens, so also this one.

## Development

The layout is `css/mobile-sheet.css` alone; the behavior is `src/main.js`, dnd5e's sheet with one more class and
the ability scores moved into the scrolling column. There is no build step: edit the files and bump the version in
`module.json`.
