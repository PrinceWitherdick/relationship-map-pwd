# Relationship Map - by PWD

A shared board of who knows whom, for [Foundry Virtual Tabletop](https://foundryvtt.com). Put your characters and NPCs on it as portraits, draw curved, labelled, coloured lines between them, and arrange it together: every player can draw on a map they can see, and every change reaches the whole table at once.

It works with any game system.

![A relationship map: portraits joined by coloured, captioned lines, two named groups, map tabs along the top and the tools along the bottom](docs/images/relationship-map.webp)

**Documentation:** the [wiki](https://github.com/PrinceWitherdick/relationship-map-pwd/wiki) has a full guide, with pictures of every tool.

## Features

- **Collections of maps.** A world can hold several collections, and each collection can hold several named maps ("The Court", "The Docks", "Who owes whom"). Each map has its own people, its own lines and its own layout, and the same person can stand on more than one. Nothing is made for you: every collection and every map in it is one somebody added.
- **Drawn together.** Every player who can see a map can move people and draw lines on it. Changes are saved to the world and appear on everyone's screen straight away.
- **Hidden until shown.** A new map starts out as the GM's own. The GM shows it to the players with the eye on the strip of map tabs when it is ready.
- **Lines that say something.** Click a line to write on it and choose its colour, which way it reads (one way, both ways, or neither), whether it is solid, dashed or dotted, and how big its words are. There are eight named colours, forty more in the palette, and colours of your own. The next line you draw in a collection starts out in the pen you last used there.
- **A map that grows with its cast.** The map pans and zooms, grows as people are added, and keeps its captions clear of the faces and of each other. People can be put down on the open paper around the map as well as on it. Rest on a face to light up that person's whole web.
- **Several people at once.** Shift-click faces, or Shift-drag a box around them, to select several people. Drag any of them, or use the arrow keys, to move them all together as one undo step.
- **Named groups.** Draw a box or an oval around some people and name it ("The hunters", "The elders"). The outline follows its members as they move, groups can overlap or sit inside each other, and each has its own colour and a solid or dashed outline. Drag a group's name to move everyone in it, or drag its corners to resize it (Shift for a square or a circle); shrinking it past somebody takes them out.
- **Arrange.** Press **Arrange** and the lines pull the people they join together until the map settles into a layout of its own. It moves people on your screen only, and you can drag anyone while it runs. A **Pull** dial sets how hard each line pulls; **Keep** saves the new layout for everyone as one undo step, and **Put back** returns everyone to where they were.
- **Labels under a name.** Give someone a short label under their name, such as *Iron Knight* or *Deceased*. A label belongs to that person on that map only, so the same character can be *Squire* on one map and *Deceased* on another. It can run to three lines, and the name, label and chips can stand below, above, left or right of the portrait.
- **Tag chips.** Put small coloured tags under someone's name, such as *Noble* or *Outcast*, each with an optional icon: a built-in one, or an image of your own such as a clan's sigil, drawn in the chip's colour. A chip made on one map can be worn on any other. A built-in **Dead** chip follows Foundry's own Dead status, going on and off by itself as people die and come back.
- **New person.** Make a new actor with Foundry's own Create Actor dialog and put them straight on the map: press **New person** at the foot of the **Add someone** window.
- **Undo and redo** for your own changes on a map (Ctrl+Z, Ctrl+Shift+Z), never anybody else's.
- **Drawn for your eyes.** Four dials under the map make names, words, lines and arrowheads bigger or smaller for you alone, and a checkbox hides the captions. On a map's Scene, **Map tools** in the Scene controls opens the same dials and checkbox, with the Draw lines, Group and Arrange tools, Undo, Redo, Add someone, and **Open map** on its title bar. A client setting draws every map in high contrast, with a dash pattern per colour so colour is never the only thing telling two lines apart.
- **Light and dark.** Follows Foundry's own light or dark setting for application windows.
- **Pop out** (Foundry v14). **Pop out** on the window's title bar moves the map into a browser window of its own, to keep beside the table or on a second screen. Its dialogs and messages appear in that window too, and so do the sheets of the people on it on systems whose sheets are built for Foundry v13 and later. **Pop back in** puts it back where it was.
- **Save a picture.** **Save picture** on the window's title bar saves the map you are on as a PNG, to post in a chat or a campaign wiki. It is drawn as you see it (your theme, your dials, captions on or off) but always whole and sharp, whatever you are zoomed into, and cropped to the people and lines on it. Before it is saved you can crop it further: drag the box's edges and corners (or use the arrow keys) round the part you want, or press **Save picture** straight away for all of it. Anyone who can see a map can save a picture of it.
- **Maps on Scenes.** **Show on a Scene** on the window's title bar puts the map you are on onto a Scene of its own, drawn on the canvas under the tokens, the ruler and the pings. It is the same map: a change in the window shows on the Scene at once, and the other way round. The Scene opens with **Relationship map** picked in the Scene controls, so you can straight away move people, draw lines from a portrait's link handle as in the window, write on lines, labels and chips, resize groups, drop actors from the sidebar onto it, and go to the map's other boards; pick Tokens to move tokens. With Tokens picked, the portraits, lines and groups still answer as the window's hand does (hover, drag, click for a bar, double-click for a sheet), while open paper and the tokens on top stay Foundry's. Resting on a portrait, a line's words or a group's name shows the same tooltip as in the window. **Draw lines**, **Group** and **Arrange** are in **Map tools**. After a reload, the Scene comes back zoomed and panned where you left it.
- **Out of the way.** Collections are kept out of the Journal sidebar list. A "Relationship Maps" button in the Journal sidebar opens the map you were last on, and map windows you leave open come back after a reload, zoomed and panned where you left them, as does a map's Scene.

## Installation

In Foundry, open **Add-on Modules**, choose **Install Module**, and paste this manifest URL:

```
https://github.com/PrinceWitherdick/relationship-map-pwd/releases/latest/download/module.json
```

Then enable **Relationship Map - by PWD** in your world's module settings.

## Getting started

1. Open the **Journal** sidebar (the book tab) and press **Relationship Maps** at the top. In a world with no collection yet, you are asked to name the first collection and the first map in it.

   ![The Journal sidebar tab, and the Relationship Maps button under Create Entry and Create Folder](docs/images/journal-sidebar-button.webp)

2. Press the **+** beside the map tabs to add another map to the collection.
3. Drag actors from the **Actors** sidebar onto the map, or press **Add someone** under it.
4. Drag from the small link handle on a portrait to another portrait to draw a line, or Alt-drag from anywhere on the portrait. To draw several, press **Draw lines** under the map: then drag from one portrait to another, or click one and then the other. Click a line to write on it and style it.
5. Right-click a portrait to take that person off the map. Double-click it to open their sheet. Shift-click portraits, or Shift-drag a box on open paper, to select several and move them together.
6. Rest the pointer on someone and click **Add a label** under their name (or click their name, or a label that is already there) and type. Enter starts a new line, up to three. Choose where the name and label go (**Above**, **Below**, **Left** or **Right** of the portrait) and whether to **Italicize** the label, then press **Save** (or Ctrl+Enter). An empty label removes it. The full text shows when you rest the pointer on their portrait. In the same bar, **Add chip** puts a tag chip on them: pick one already made, or choose **New chip…** to name one and give it a colour and an icon. Click a chip in the bar to change it, or its × to take it off. A new label starts with **Italicize** set as the last label saved on that map. Every change, deleting a chip included, shows on the map as you make it, for you alone, and **Save** keeps them all as one undo step; Escape, the ×, or clicking away puts everything back as it was.
7. Press **Group** under the map to draw a named outline: with people selected it groups them at once, otherwise drag a box around the people to put in it. Click a group's name to rename, recolour or reshape it, or to put the selected people in or take them out. While it is selected, drag a corner handle to resize it: hold Shift for a square or a circle, and shrink it past somebody to take them out of the group.
8. Use the strip of tabs above the map to add, rename, reorder, hide and delete maps. Use **Collections** on the window's title bar to switch collections or make another.

### Who can do what

| | Player | Trusted Player | GM |
|---|---|---|---|
| See and draw on a map the GM has shown | Yes | Yes | Yes |
| Add, rename, reorder and delete maps in a collection | Yes | Yes | Yes |
| Make a new collection | No | Yes | Yes |
| Make a new actor with **New person** (in **Add someone**) | If allowed | If allowed | Yes |
| Hide or show a map | No | No | Yes |
| Delete a whole collection | No | No | Yes |

**New person** follows Foundry's own **Create New Actors** permission, so players see it in the **Add someone** window only where the GM has given their role that permission. An actor a player makes this way can be seen by everyone at the table; one the GM makes stays hidden, like any new actor.

Collections are ordinary journal entries owned by everyone at the table, which is what lets every player draw on their maps. Hidden maps are hidden from view, not encrypted: like anything hidden in Foundry, a determined player with the browser console can still read them.

### Settings

- **High-contrast relationship maps** (per user): stronger line colours, a dash pattern per colour, heavier rims.
- **Reopen relationship maps after a reload** (per user): on by default. Also puts a map's Scene back where you had it zoomed and panned.

### For macros and other modules

```js
const api = game.modules.get("relationship-map-pwd").api;
api.open();              // the map you were last on
api.open("The Court");   // a collection by name or id
api.choose();            // pick a collection from a list
```

## Compatibility

Foundry VTT v13 and v14. No game system is required or assumed.

## Development

```
npm install
npm test
npm run lint
```

The tests run under [Vitest](https://vitest.dev) against the real templates and stylesheet, with small stand-ins for the Foundry globals.

## Credits

Built by PrinceWitherdick. The relationship map was first built for the [Stonetop system for Foundry VTT](https://github.com/PrinceWitherdick/stonetop-pwd) and has been rebuilt here as a module of its own. Created in collaboration with AI to facilitate quick development.

The map's picture on the Scene controls, the Journal sidebar button and the map window (`styles/icons/relationship-map.svg`) is "checkbox-tree" by [Lorc](https://lorcblog.blogspot.com), from [game-icons.net](https://game-icons.net), licensed under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). The original's black background square is removed and its box cropped to the drawing; the drawing itself is unchanged.

## License

The code is released under the [MIT License](LICENSE). The map's picture keeps its own licence, CC BY 3.0 (see Credits).
