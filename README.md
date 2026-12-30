# Storigin

Export your family tree. Get an illustrated atlas of your ancestors.

[Version française](README.fr.md)

![The map of a family in 1870, with one ancestor's journey and her card](docs/images/person.webp)

Storigin reads the export of your genealogy site or program and builds a complete website from it, on your own computer:

- **Map**: engraved relief, the borders of the time, and every move of every ancestor along a ruler of years.
- **Lineage, lives, trades, figures**: the fan chart, who was alive together, what they did, how long they lived, how far they went to marry.
- **Places**: Wikipedia, a picture, and the family's own traces there.
- **The weather on the day they were born**: measured nearby, recomputed, or only the season, and it always says which.
- **Notables**: ancestors who match a Wikidata entry, and famous people born in the same towns.
- **Documents**: your scans and photographs, tied to the right people.
- **Booklets**: a small book to leaf through for each ancestor, each place, each side of the family.

Living people are left out before anything is drawn. There is no server and no account.

| | |
|---|---|
| ![Fan chart](docs/images/lineage.webp) | ![Figures](docs/images/figures.webp) |
| ![A booklet](docs/images/booklet.webp) | ![The cover](docs/images/cover.webp) |

All the people in these pictures are invented.

## Start

You need [Node.js](https://nodejs.org) 22 or later. Download this repository (green **Code** button, **Download ZIP**, then unzip it), open a terminal in its folder, and run:

```bash
npm install
```

```bash
npm start
```

Your browser opens on a page where you can drop your files, or try an invented family first.

There are three ways to go on. They can be combined.

## Mode 1. Your export, and nothing else

![The page where you drop your files](docs/images/import.webp)

**From Geneanet**

1. Open the [export page of your tree](https://gw.geneanet.org/my-tree/operations/export) (*Menu*, *Exporter & Restaurer*, *Exports et sauvegardes*), tick *Mon arbre en ligne* (your online tree) and download the GEDCOM file.
2. Geneanet delivers your pictures separately. From your account's dashboard, download all your documents: they come as one or more zip files, often named `…_media_images_1.zip`.
3. Drop everything on the page at once, without unzipping.

**From another program.** Gramps, Heredis, MyHeritage, Ancestry, Family Tree Maker, RootsMagic, webtrees and most others can write a GEDCOM file. Drop it with the folder or the zip of its media.

The atlas appears within seconds for a small tree. Wikipedia and the weather arrive while you read; a large tree can take many minutes the first time, because public databases limit the pace.

Open the **Workshop** to finish the work by hand:

- files tied to nobody, with likely people to choose from;
- places that were not found;
- impossible dates;
- who stands at the foot of the tree, the title, the privacy settings.

Your corrections are kept beside the export, so they apply again when you import a newer one.

**Download my atlas** gives you a zip. Open its `index.html`, or [put it on the web](docs/HOSTING.md).

<details><summary>The same thing from a terminal</summary>

Put your files in `sources/`, then:

```bash
npm run atlas
```

The site is written to `out/`. `npm run atlas -- --help` lists the options.

</details>

### How a picture finds its person

Strongest evidence first:

1. what you said;
2. the clock of the file in a Geneanet archive, which matches a stamp in the GEDCOM;
3. the path or deposit number written in the GEDCOM;
4. the name, the year and the kind of record in the file name (`Duvallon Marie naissance 1858.jpg`).

A doubtful match is never made silently: the file waits in the Workshop.

## Mode 2. With an AI that works for you

In the atlas, choose **Workshop**, then **Ask an AI for help**. Pick **Claude, ChatGPT, Gemini or Mistral** and paste your API key.

![The assistant](docs/images/assistant.webp)

It looks for missing places, suggests who is on a picture, questions impossible dates, checks facts on Wikipedia and helps you write the story of an ancestor. It only proposes: you accept or refuse each change.

- The key goes from your browser straight to the provider you chose. It is forgotten when you close the page, unless you tick the box to remember it. Never tick it on a shared computer.
- The provider bills you directly, and receives what you type and the parts of the atlas the assistant reads. Living people are not in the atlas, so they are not sent.
- Claude Opus 5.6, the default for Claude, requires the provider to retain data for 30 days. You can choose another model in the list.

## Mode 3. Prompts only

You already have a site, prefer another language, or want to rebuild this one your own way? The method is written down for coding agents (Claude Code, Codex, Cursor, Gemini CLI and others).

| You want to | Give your agent |
|---|---|
| Adapt this repository | the repository, which it reads through [AGENTS.md](AGENTS.md), and your request |
| Improve a site you already have | [prompts/adapt.md](prompts/adapt.md) |
| Rebuild the same atlas from nothing | [prompts/rebuild.md](prompts/rebuild.md) |
| Paste one single file in a chat | [prompts/all-in-one.md](prompts/all-in-one.md) |

The guides they rely on are worth reading on their own: [method](prompts/guides/method.md), [sources](prompts/guides/sources.md), [pitfalls](prompts/guides/pitfalls.md), [design](prompts/guides/design.md), [privacy](prompts/guides/privacy.md).

## Privacy

- **Your files stay in your browser**, or on your computer with the terminal version.
- **What goes out:** place names, coordinates and dates, to public databases. Never a person's name, unless you ask for the WikiTree lookup below. To find ancestors on Wikidata, Storigin asks who was born and died on given days, and compares the names on your side.
- **Living people:** anyone without a death record born less than 111 years ago, or whose dates cannot be estimated. They become a nameless "Living", and their names are also removed from the notes of others. Civil records wait 25 years after a death.
- **If you copy this repository to publish your own version**, `.gitignore` already keeps exports, pictures and finished atlases out of it. `npm run check:privacy` checks once more.

Software can miss something, such as a nickname in a note. Read your atlas before you share it.

## Finding more

Every card of someone who has died ends with **Look for more**: searches already filled in with the name, the years and the place, on FamilySearch, WikiTree, Geneanet, MyHeritage, Ancestry, Find a Grave and Geni. Nothing is sent until you click.

Where a line stops, WikiTree may know more. From a terminal:

```bash
npm run atlas -- --wikitree
```

or, with `npm start`, tick the WikiTree setting in the **Workshop**. For each direct ancestor whose father or mother is unknown, Storigin asks WikiTree's public API for profiles with the same name and years, keeps the likely ones, and shows them on the card with the parents they give. This sends the names and years of those ancestors, who are dead, to api.wikitree.com; the living are never looked for. WikiTree only answers its own pages, so the page reaches it through the local server of `npm start` or `npm run preview`, not from a downloaded atlas. A match is a lead, not a fact: check it before you add anything to your tree.

In the Workshop, a match's parent can be added with one click. It becomes a correction, like the others: your export is not changed.

The **Leads** view lists the direct ancestors whose father or mother is unknown, nearest first, with the WikiTree matches. In the Workshop, mark where each search stands and keep a note of the books you searched: it is saved with your corrections.

In the Workshop's list of places not found, **It is not a place** turns words written in a place field (“Original settler of the valley”) into a note.

### Pictures your export only points to

Some exports, FamilySearch's among them, give the address of each picture rather than the picture. Bring them home once:

```bash
npm run media
```

The files go to `sources/web-media/`, named after their address, and the next `npm run atlas` ties each one to its people. Only the addresses are sent, never a name, and the pictures of living people are left where they are. It can be stopped and started again; it carries on where it stopped.

## Taking your tree back

**Download the tree (GEDCOM)**, in the Workshop, writes your export with your corrections and the parents you added, for Gramps, MyHeritage, Ancestry, FamilySearch or any other program. The records of your export are kept as they came. The file is named after the day, `tree_2026_12_29.ged`, so it never replaces an older one. Living people are left out unless you tick the box; keep a file with them to yourself.

From a terminal, the same file goes to `exports/`, with `_2`, `_3` if you write several the same day:

```bash
npm run atlas -- --gedcom
```

## What it does not do

- It invents nothing: an unknown date is estimated and drawn as an estimate, an unknown fact stays unknown.
- It does not search archives for you, and never links your tree to a celebrity by name alone.
- Station weather before 1940 is mainly for Europe and North America; season reconstructions cover Europe only.
- The interface exists in English, French and Spanish.

This is a first version. It has been tested on invented trees written the way Geneanet and other programs write them, up to 10,000 people. If your export trips it, [open an issue](https://github.com/etienne0101/storigin/issues) with an invented example, never with your own file.

## Going further

- [Customise](docs/CUSTOMISE.md): colours, trades, events, languages, sources
- [Put your atlas online](docs/HOSTING.md), in public or for the family only
- [Data model](docs/DATA-MODEL.md)

```bash
npm test
```

```bash
npm run build
```

```bash
npm run test:browser
```

## En français

Storigin transforme l'export de votre arbre en un atlas illustré : carte, lignée, métiers, météo du jour de naissance, documents, livrets. Trois façons de s'en servir :

1. **L'export seul.** Déposez votre GEDCOM et vos zips de médias Geneanet, l'atlas se construit tout seul.
2. **Avec une IA.** Ajoutez votre clé Claude, ChatGPT, Gemini ou Mistral : elle propose des corrections, vous décidez.
3. **Les prompts.** Donnez les guides à votre agent pour adapter votre site ou refaire celui-ci.

Tout est expliqué dans le [mode d'emploi en français](README.fr.md). L'interface existe aussi en français.

## Credits and licence

The code is under the [Apache 2.0 licence](LICENSE). Data and pictures keep their own licences, listed on the atlas's **Sources** page: OpenStreetMap, OpenFreeMap, OpenHistoricalMap, Wikidata, Wikipedia, Wikimedia Commons, GeoNames through Open-Meteo, geo.api.gouv.fr, IGN and BnF, Météo-France, NOAA, Copernicus ERA5, Luterbacher et al. 2004 and Xoplaki et al. 2005. Keep that page in what you publish.

Storigin is not affiliated with Geneanet or with any program named here.
