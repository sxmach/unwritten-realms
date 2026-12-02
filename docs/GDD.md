# The Unwritten Realms — Game Design Document

अनलिखे लोक · Dec 2, 2026 · @kirito

## How to read this

The foundational design is complete: 56 decisions are recorded, and the four flagged items were settled on 2 December 2026. Implementation can begin.

| Status | Meaning |
| --- | --- |
| **Confirmed** | Sai chose it explicitly (Decisions 01–23, 34, 43, 56). Source of truth. |
| **Decided** | Current design (from Decision 24 on), open to Sai's override at any time. |
| **Provisional** | A working name, number or list that will be tuned in playtesting. |
| **Open** | Not decided yet; deliberately deferred. |

Names such as class names, ancestry names and attribute names are provisional everywhere unless marked otherwise.

## Settled flags

Sai settled the four flagged decisions on 2 December 2026; all four are now Confirmed.

1. **Player-vs-player defaults to Off.** Players can still be villains toward the world, keep secrets and make secret deals with NPCs, but they cannot attack, rob or betray each other's characters unless the group switches PvP on in the table charter.
2. **"Vanavasi" is renamed.** The tree-born lineage is now **Vrikshaja** (provisional name). The class name Tantrik stays under review.
3. **At full Corruption (10) the character becomes the DM's villain.** It leaves the player's control and joins the world as a DM-controlled antagonist; the player makes a new character.
4. **Version 1 scope stands as planned.** A full playable session first; the living world in Version 1.5; generation and AI in Version 2.

## Vision and core principles

The Unwritten Realms is an online multiplayer tabletop RPG set in a dark, folklore-first fantasy subcontinent, where the DM runs the world from a laptop and players join from their phones by scanning a QR code.

- **The application manages the game; the DM manages the experience.** The app does the bookkeeping; the DM keeps final authority over everything and can override any rule, roll or outcome.
- **Every decision becomes history.** The world remembers. Player actions, including villainous ones, change it permanently.
- **Consequences, not walls.** The game rarely blocks an action. It answers with consequences: reputation, faction reactions, injuries, corruption.
- **Folklore first.** Not every legend is true and not every supernatural being is evil.
- **Power has a price.** Powerful magic always costs something.
- **Playable without AI.** AI is an optional assistant to the DM; nothing it produces is canon until the DM approves it.
- **No install, no accounts.** Players open a browser and play.
- **Rooted, not reproduced.** The world draws on the subcontinent's geography, architecture and folklore, but is fictional; it does not depict real communities, deities or sacred practices directly.

## Decision register

Every design decision so far, in order. Details for each are in the sections below.

| # | Decision | Choice | Status |
| --- | --- | --- | --- |
| 01 | World structure | The Alternate Subcontinent | Confirmed |
| 02 | Geography | Reimagined geographical India | Confirmed |
| 03 | Historical state | Age After the Collapse + Age of Awakening | Confirmed |
| 04 | Mythology | Folklore-first, layered supernatural | Confirmed |
| 05 | Playable ancestries | Human-dominant, rare supernatural lineages | Confirmed |
| 06 | Player freedom | Open sandbox + emergent world simulation | Confirmed |
| 07 | DM operation | Traditional + automated + optional AI | Confirmed |
| 08 | Player interface | Character-sheet-first | Confirmed |
| 09 | Player actions | Buttons + free-form typed actions | Confirmed |
| 10 | Magic | Hybrid: knowledge, spiritual, innate, forbidden | Confirmed |
| 11 | Classes | Starting class + cross-discipline learning | Confirmed |
| 12 | Progression | XP/levels + skills through use/training + milestones | Confirmed |
| 13 | Death | Permanent death possible; rare, costly return | Confirmed |
| 14 | Combat | Tactical for major fights, narrative for small ones | Confirmed |
| 15 | World map | Hybrid: fixed base + DM edits + approved generation | Confirmed |
| 16 | Map and travel | Painted map + hidden route network + local tactical grid | Confirmed |
| 17 | Map knowledge | Shared party layer + private layer + rumour markers | Confirmed |
| 18 | Time | Hybrid clock: action-driven + DM control + time skips | Confirmed |
| 19 | Factions | Profiles + goal clocks + reputation + approved consequences | Confirmed |
| 20 | Core roll | d20 + modifier vs difficulty, advantage/disadvantage | Confirmed |
| 21 | Outcomes | Pass/fail + criticals; graded bands for risky checks | Confirmed |
| 22 | Attributes | Classic six roles, themed Hindi names + English subtitles | Confirmed |
| 23 | Skills | Proficiency, earnable through use/training; Expertise via mentor or milestone | Confirmed |
| 24 | Health | HP + lasting injuries + exhaustion track (0–6) | Decided |
| 25 | Attribute generation | Point buy, with a standard array as the quick option | Decided |
| 26 | Ancestry mechanics | Traits, not attribute bonuses; rarity has social weight | Decided |
| 27 | Origins | Background that gives attribute bonuses, skills, a contact and a rumour | Decided |
| 28 | Attribute names | Bala, Phurti, Dum, Buddhi, Soojh, Prabhav | Provisional |
| 29 | Skill list and earning rule | 18 skills; practice marks, one per skill per session | Decided |
| 30 | Class structure | 6 classes, a Path at level 3, Disciplines from other classes | Decided |
| 31 | Level range | Levels 1–12 | Decided |
| 32 | Difficulty scale | DC 5 to 30 in steps of 5 | Decided |
| 33 | Magic resource | Focus points; overcasting causes exhaustion; forbidden magic costs Corruption | Decided |
| 34 | Corruption | Supernatural taint track 0–10, separate from morality; at 10 the character becomes a DM villain | Confirmed |
| 35 | Turn structure | Individual initiative; Move + Action + Minor + Reaction | Decided |
| 36 | Defence and grid | Armour Class; square grid, 1 square = 1.5 m | Decided |
| 37 | Rest | Short rest and long rest; injuries need time or treatment | Decided |
| 38 | Dying | 0 HP = dying + an injury; three death saves | Decided |
| 39 | XP | DM awards XP with app-suggested values; milestones unlock separately | Decided |
| 40 | Inventory | Slot-based carrying | Decided |
| 41 | Economy | Copper, silver, gold; silver standard; barter and favours | Decided |
| 42 | Secret actions | Private player-to-DM channel | Decided |
| 43 | Table charter | Session-zero settings for PvP (default Off), secrets, content lines | Confirmed |
| 44 | Split parties | Each group keeps its own time; resync on reunion | Decided |
| 45 | Seasons | Hot, monsoon and cool seasons affect routes and events | Decided |
| 46 | Reputation scale | 7 steps from Hunted to Revered; applies only if the faction knows who acted | Decided |
| 47 | Faction clocks | 4, 6 or 8 segments; DM-set links between clocks | Decided |
| 48 | Generation boundary | Fixed macro-world; DM-made story places; generated minor details | Decided |
| 49 | Dice | Digital rolls by default; physical dice optional per campaign | Decided |
| 50 | Journal | Auto log + quests + personal, party and secret notes | Decided |
| 51 | Group size | 1 DM + 2–6 players | Decided |
| 52 | Joining | QR + name; reconnect with a 4-digit character PIN | Decided |
| 53 | Visual direction | Illuminated manuscript and miniature-painting UI | Decided |
| 54 | Language | English UI with Devanagari key terms; Hindi later | Decided |
| 55 | AI scope | DM-only panel, provider-agnostic, off by default | Decided |
| 56 | Version 1 scope | Core play loop first; simulation depth later | Confirmed |

## World: setting, history, mythology

The world is a fictional subcontinent that keeps the broad shape and feel of India (Himalaya-like ranges, great rivers, forests, deserts, coasts) but adds invented mountains, rivers with supernatural sources, inland seas, islands, underground cities and geographical anomalies. *(Decisions 01–02, Confirmed.)*

**History (Decision 03, Confirmed).**

- **The ancient civilisation** linked its cities through trade, architecture, knowledge and systems of power.
- **The Collapse** silenced the cities, buried the roads and scattered knowledge. Its cause is disputed and unknown.
- **The Awakening**, generations later: temples activate, folklore creatures appear, sealed passages open, artefacts stir. Its cause is also unknown.
- Both causes stay unresolved deep lore. The DM may decide them privately later; the app never states them.

**Mythology in three layers (Decision 04, Confirmed).**

| Layer | Scale | Examples |
| --- | --- | --- |
| Local folklore | A village or road | Village spirits, cursed wells, sacred groves, haunted roads, local taboos |
| Regional powers | A forest, river, mountain or city | Forest guardians, shape-shifters, serpent courts, shrine entities, river spirits |
| Forgotten forces | The whole world | Beings older than records, ancient pacts, forces tied to the Collapse and Awakening |

Different communities may explain the same phenomenon differently, and the app supports this: lore entries can hold several competing versions, each marked by who believes it.

**Tone.** Dark fantasy with mature themes, including violence, cruelty and moral compromise, shown without gratuitous gore. The table charter's content lines can tighten this for each group.

**Cultural care.** Real deities are not used as monsters or enemies. Rituals and sacred practices are invented or abstracted. Ancestry and faction names avoid naming living communities.

## World map, travel and map knowledge

The map has three layers on screen and three layers of knowledge, and travel runs on a hidden network of routes. *(Decisions 15–17.)*

**What is fixed, made or generated (Decision 48).**

| Layer | Who makes it | Contents |
| --- | --- | --- |
| Fixed foundation | Designed once, before play | Regions, major mountains, rivers and seas, capitals, major roads, faction seats |
| DM-made | DM, before or during play | Named towns and villages, story sites, quest locations, NPC homes |
| Generated | App, only with DM approval | Minor ruins, dungeon layouts, wayside shrines, encounters, rumours, NPC and place names |

**Travel.** The painted map is the picture. Under it, every place is a node and every route is a link carrying: travel time in days, terrain (road, river, forest, mountain pass, desert, sea), danger level 0–5, controlling faction, and seasonal state (open, flooded, snowed in). Choosing a route advances the clock and may trigger a travel event weighted by danger. Local scenes such as fights, dungeons and buildings use the square tactical grid.

**Map knowledge.**

| Layer | Who sees it | How a place gets there |
| --- | --- | --- |
| Party map | All players | Discovered together, or shared by a player |
| Private map | One player | Found alone, learned in secret, bought from an NPC |
| Rumour markers | Whoever heard it | Told by an NPC, song, book or legend; shown as dotted and unverified until visited |
| DM view | DM only | Everything, including the truth behind each rumour |

A rumour can be true, partly true or false. Visiting it resolves it on the map. Players can pass a private marker or rumour to another player, or sell it to an NPC.

## Time, factions and reputation

The world moves on a shared calendar; factions chase goals on clocks; players earn reputation that follows them only when people know what they did. *(Decisions 18–19.)*

**Calendar.** 12 months of 30 days in three seasons of four months (month names provisional). Time advances automatically for travel, rest, training, crafting and healing. The DM can advance, pause or rewind it.

**Seasons (Decision 45).**

| Season | Effect on the world |
| --- | --- |
| Hot | Desert and plains routes cost exhaustion without water; wells and water rights matter |
| Monsoon | Rivers flood (some routes close, river travel speeds up); forests grow more dangerous; harvest festivals follow |
| Cool | High passes snow in; armies and caravans move; best season for long journeys |

**Time skips.** Between sessions the world is frozen. The DM can run a skip of any length; the app advances faction clocks and scheduled events and shows a summary of changes. Nothing applies until the DM approves the summary.

**Split parties (Decision 44).** If the party splits, each group keeps its own place on the calendar. The world clock follows the group furthest ahead. When groups reunite, the one behind catches up, and its waiting time becomes downtime they can use to rest or train.

**Factions.** Each faction has a profile (identity, leader, seat, territory on the route network, allies, enemies, resources in broad terms) and 1–3 active goal clocks.

- **Clocks (Decision 47)** have 4, 6 or 8 segments. Time and player actions fill or empty them. A full clock triggers its event.
- The DM can link clocks, for example "when the Serpent Court reclaims the drowned city, the River League's trade clock loses 2".
- When players do something big, the app proposes reactions and clock changes (optionally AI-assisted). The DM approves, edits or rejects each one.

**Reputation (Decision 46).** Seven steps per faction, for each player and for the party: Hunted (−3), Hostile (−2), Distrusted (−1), Unknown (0), Trusted (+1), Honoured (+2), Revered (+3).

- Reputation adds or removes advantage on social checks and decides how NPCs open a conversation.
- **Known or unknown:** a deed changes a player's personal reputation only if the faction learns who did it. Until then it is a hidden "pending" entry the DM can reveal. This makes secret villainy possible.
- Each faction uses the party's standing unless it knows a player personally.

## Characters

A character is built in seven steps on the phone: ancestry, origin, class, attributes, skills, equipment, and personal details including one secret only the DM sees.

**Creation steps.**

1. **Ancestry**: Human, or a rare lineage if the DM allows it in this campaign.
2. **Origin**: the life before adventuring (attribute bonuses, skills, a contact, a rumour).
3. **Class**: the starting discipline.
4. **Attributes** (Decision 25): point buy, 27 points, scores 8–15 before bonuses; or the quick standard array 15, 14, 13, 12, 10, 8. Rolling is off by default; the DM can enable it.
5. **Skills**: from origin and class.
6. **Equipment**: a class kit plus origin item, or starting silver to buy your own.
7. **Personal details**: name, look, a bond to someone or something, a fear or taboo, and **a secret** visible only to the DM.

**Attributes (Decision 22 Confirmed; names Decision 28 Provisional).** Modifier = (score − 10) ÷ 2, rounded down. Maximum score 20.

| Name | Role | Governs |
| --- | --- | --- |
| बल Bala | Strength | Melee power, lifting, carrying capacity |
| फुर्ती Phurti | Dexterity | Agility, aim, stealth, initiative, defence in light armour |
| दम Dum | Constitution | HP, stamina, resisting poison, disease and exhaustion |
| बुद्धि Buddhi | Intelligence | Lore, scripts, investigation, knowledge-based magic |
| सूझ Soojh | Wisdom | Perception, insight, survival, spiritual magic |
| प्रभाव Prabhav | Charisma | Persuasion, deception, bargaining with spirits and people |

These are everyday Hindi words chosen to avoid sacred terms. They should be checked by a few native speakers before they are final.

**Ancestries (Decisions 05, 26).** Ancestries give traits, not attribute bonuses, so any ancestry can play any class. Supernatural lineages are rare: the DM decides per campaign whether they are allowed, and NPCs react to visible signs of them.

| Ancestry | Traits (provisional) | Cost or complication |
| --- | --- | --- |
| Human | One extra skill proficiency; once per long rest, reroll a failed check | None; humans are the norm |
| Naga-blooded | Swim speed, hold breath 10 minutes, resistance to poison, sense vibrations within 3 m | Sluggish in cold (disadvantage on Phurti checks); scales or eyes may be noticed |
| Yaksha-blooded | Sense buried metal, treasure and hidden chambers within 10 m; advantage on oaths and bargains with spirits | Bound by their word: breaking a sworn promise adds 1 exhaustion until amends are made |
| Vrikshaja (tree-born; provisional name) | Move through undergrowth without trace; speak simply with beasts | Uneasy in cities: no exhaustion recovery from a long rest inside a city's walls |

**Origins (Decision 27, list provisional).** Each origin gives +2 and +1 to two attributes, two skill proficiencies, a kit or tool, **one NPC contact**, and **one rumour marker** on the player's private map. Examples: Temple Scribe, River Trader, Village Healer, Caravan Guard, Stepwell Keeper, Court Servant, Wandering Performer, Exile.

**Skills (Decisions 23, 29).** Proficiency bonus: +2 at levels 1–4, +3 at 5–8, +4 at 9–12. Expertise doubles it.

| Attribute | Skills |
| --- | --- |
| Bala | Athletics |
| Phurti | Acrobatics, Stealth, Sleight of Hand |
| Buddhi | Ancient Lore, Occult Lore, Investigation, Nature, Medicine |
| Soojh | Perception, Insight, Survival, Spirit Lore, Animal Handling |
| Prabhav | Persuasion, Deception, Intimidation, Performance |

Dum has no skills; it is used for endurance saves.

**Earning proficiency.**

- **Use:** an untrained skill earns a practice mark when used on a risky check or a check that mattered. Maximum one mark per skill per session, which stops grinding. Three marks become proficiency at the next long rest.
- **Training:** a mentor, 10 downtime days and a fee grant proficiency.
- **Expertise:** 30 days with a master, or a story milestone. Limit: 1 Expertise at levels 1–4, 2 at 5–8, 3 at 9–12.

**Classes (Decisions 11, 30; names provisional).**

| Class | Role | Key attributes | Hit die | Magic access |
| --- | --- | --- | --- | --- |
| Yoddha | Frontline warrior, weapon mastery, leadership | Bala, Dum | d10 | None at start |
| Rakshaka | Defender, battlefield control, warding | Dum, Soojh | d10 | Spiritual (wards) |
| Dhanurdhara | Ranged combat, tracking, survival | Phurti, Soojh | d8 | None at start |
| Chora | Stealth, deception, traps, opportunistic strikes | Phurti, Prabhav | d8 | None at start |
| Vaidya | Medicine, restoration, protection | Soojh, Buddhi | d8 | Knowledge, spiritual |
| Tantrik *(name under review)* | Rituals, occult knowledge, spirit manipulation | Buddhi, Prabhav | d6 | Knowledge, spiritual, forbidden |

- **Paths:** at level 3 each class chooses one of two Paths (12 Paths to design).
- **Disciplines:** at levels 4, 8 and 12, or through a milestone, a character can learn a Discipline, a set of three abilities from another class. It needs a teacher, a text or an artefact in the story. This is how a Yoddha learns to heal or a Chora learns rituals.
- **HP:** level 1 = maximum hit die + Dum modifier; each later level adds the hit die's average + Dum modifier.

## Core resolution

Every uncertain action is one roll: d20 + attribute modifier + proficiency (if proficient) against a Difficulty Class (DC) set by the DM. *(Decisions 20–21, 32.)*

**Difficulty scale.**

| DC | Meaning |
| --- | --- |
| 5 | Very easy |
| 10 | Easy |
| 15 | Moderate |
| 20 | Hard |
| 25 | Very hard |
| 30 | Nearly impossible |

**Advantage and disadvantage:** roll two d20s, keep the higher or the lower. They don't stack; one of each cancels out.

**Routine checks:** pass or fail. A natural 20 is an exceptional success; a natural 1 is a mishap.

**Risky checks** (the DM marks them, or the app suggests it for actions like forbidden rituals, poisoning, climbing a temple face, or bargaining with a spirit) use graded bands:

| Result | Band |
| --- | --- |
| Beat the DC by 10 or more | Exceptional success |
| Meet or beat the DC | Success |
| Miss by 1–4 | Success at a cost |
| Miss by 5 or more | Failure with a consequence |

A natural 20 moves the result one band up; a natural 1 moves it one band down.

**Who chooses the cost.** The app shows the band. The DM picks the cost or consequence, typing it freely or choosing from a cost library (lose an item, take an injury, gain exhaustion, raise an alarm, gain Corruption, a faction clock ticks, a spirit takes notice). AI can suggest costs if enabled.

**Saves** use the same roll: Dum against poison and exhaustion, Phurti to dodge, Soojh against fear and possession, and so on.

## Health, injury, exhaustion, death

Harm is tracked three ways: HP for the fight, injuries that last beyond it, and exhaustion for the toll of magic, travel and hardship. *(Decisions 13, 24, 37–38.)*

**HP** measures how long a character can keep fighting. It is fully restored by a long rest.

**Injuries** come from dropping to 0 HP, critical hits against you, and "failure with a consequence" results.

| Severity | Example | Healing |
| --- | --- | --- |
| Minor | Sprained wrist (disadvantage on Sleight of Hand) | 3 long rests, or 1 with a Vaidya's care |
| Serious | Broken arm (no two-handed weapons), poisoned wound | Treatment (Medicine DC 15) plus 10 days |
| Permanent | Lost eye, burned voice, scar from a spirit's touch | Never heals naturally; may be changed only by a milestone or bargain |

**Exhaustion** runs from 0 to 6; each stage adds to the ones before it.

| Stage | Effect |
| --- | --- |
| 1 | Disadvantage on checks |
| 2 | Speed halved |
| 3 | Disadvantage on attacks and saves |
| 4 | HP maximum halved |
| 5 | Speed 0 |
| 6 | Collapse: fall unconscious and begin dying |

Sources: overcasting magic, forced marches, hunger and thirst, heat in the hot season, some rituals and supernatural encounters.

**Rest.**

- **Short rest** (1 hour): spend recovery dice (one per level, the size of your hit die) to regain HP.
- **Long rest** (8 hours, somewhere safe): all HP, half of spent recovery dice, all Focus; exhaustion drops by 1. Injuries are not healed by rest alone. An unsafe camp lets the DM interrupt, with the chance set by the route's danger level.

**Dying.** At 0 HP a character falls, takes an injury, and makes a death save each turn: d20, 10 or higher succeeds. Three successes: stable. Three failures: dead. Any healing brings them back up.

**Death and return.** Death is real. Return is possible only through a quest, a ritual or a bargain the DM allows, and always leaves a lasting mark: a permanent injury, lost memories, Corruption, a debt to a spirit, or a changed form. There is no routine resurrection spell.

## Magic and corruption

Magic runs on one shared resource, Focus, with four traditions that each add their own price; forbidden magic skips Focus and charges Corruption instead, which makes it tempting. *(Decisions 10, 33–34.)*

**Focus (Decision 33).** A character with magic access has Focus points equal to 2 × level + the key attribute modifier (half that for magic learned through a Discipline). Abilities cost 1–5 Focus by power. A long rest restores all Focus.

**Overcasting.** With too little Focus, a character can still cast: they gain 1 exhaustion for every 2 Focus they are short (rounded up).

**Traditions.**

| Tradition | Source | Works like | Its own price |
| --- | --- | --- | --- |
| Knowledge | Scripts, mantras, alchemy | Prepared from a written grimoire; rituals take 10+ minutes and materials but no Focus | Rare materials; lost or stolen texts |
| Spiritual | A relationship with a specific spirit | Each spirit has a Favour track (−3 to +3); powers work only while its terms are kept | Breaking terms angers the spirit; Favour drops |
| Innate | Lineage or awakening | A few powers usable a set number of times per long rest; grows through milestones | Visible signs; others may hunt or exploit you |
| Forbidden | Blood rites, soul binding, forgotten forces | Always available; costs Corruption instead of Focus | Corruption; some factions punish it if they find out |

**Attention.** Any ability costing 4 Focus or more, and any forbidden act, attracts notice: the app prompts the DM to tick a nearby spirit's or faction's clock, or to roll for something arriving.

**Corruption (Decision 34).** A track from 0 to 10 that measures supernatural taint, **not morality**. A player can be a ruthless villain with 0 Corruption; villainy is tracked through reputation and factions.

- **Sources:** forbidden magic, bargains with forgotten forces, cursed artefacts, lingering in places scarred by the Collapse.
- **Marks:** at 3, 6 and 9 the character gains a Mark: a new power plus a visible sign and a cost. Example: see in total darkness, but direct sunlight burns.
- **Corruption paths:** some milestone abilities are only available to characters with Corruption 6 or more. Embracing it is a real progression route for villains.
- **Cleansing:** rest never lowers Corruption. A cleansing quest or rite lowers it by 1–3. Marks stay unless a milestone removes them.
- **At 10:** the character is Consumed. The character leaves the player's control and becomes a DM-controlled villain who stays in the world; the player makes a new character. *(Confirmed.)*

## Combat

The DM chooses per fight: tactical mode on a grid for major encounters, or narrative mode resolved with checks. Both use the same rolls and the same HP, injuries and exhaustion. *(Decisions 14, 35–36.)*

**Tactical mode.**

- **Initiative:** each character rolls d20 + Phurti modifier; the app rolls and orders turns. The DM can group identical enemies into one turn. Surprised creatures lose their first turn.
- **A turn:** one **Move** (speed in squares, usually 6 = 9 m), one **Action** (attack, cast, use an item, help, dodge, or a free-form action), one **Minor action** (draw a weapon, drink a potion, speak a command word), and one **Reaction** per round (an opportunity attack or a reaction ability).
- **Grid:** square, 1 square = 1.5 m. Diagonals cost 1. On a phone, tapping your token highlights reachable squares; tap again to move.
- **Attacks:** d20 + attribute + proficiency against the target's Armour Class (AC). A hit rolls the weapon's damage. A natural 20 doubles the damage dice and inflicts an injury.
- **Armour Class:** 10 + Phurti modifier in light or no armour; armour and shields set it higher. Heavy armour gives disadvantage on Stealth and adds 1 exhaustion per day of travel in the hot season.
- **Status effects:** a short, shared list (prone, grappled, blinded, frightened, poisoned, bleeding, burning, possessed), each with a clear icon and a duration the app counts down.

**Narrative mode.** No grid. The DM describes, players say what they do, and checks or contested rolls decide it. The DM can switch a narrative scene into tactical mode at any point, and the app places tokens from a rough layout.

**Unconventional actions.** Pushing someone off a cliff, collapsing a roof or setting supplies alight are free-form actions. The DM sets the check and the result; the app applies damage, conditions or instant defeat as approved. Surrender, retreat and negotiation are always options, and enemies use them too.

## Progression

Characters grow in three ways at once: XP raises their level, practice and training add skills, and story milestones unlock abilities nothing else can. *(Decisions 12, 31, 39.)*

**XP (Decision 39).** The DM awards XP; the app suggests amounts by category: defeating or outwitting enemies, exploring a new region, a discovery, completing a quest, and a meaningful decision. Non-violent solutions earn the same XP as fighting. Thresholds are provisional:

| Level | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| XP needed | 0 | 300 | 900 | 2,700 | 6,500 | 14,000 | 23,000 | 34,000 | 48,000 | 64,000 | 85,000 | 100,000 |

**What each level brings.**

- Every level: more HP and a class feature or a new ability.
- Level 3: choose a Path.
- Levels 4, 8 and 12: learn a Discipline from another class (needs a teacher, text or artefact).
- Levels 6 and 10: +2 to attributes (split as +1/+1 if wanted).
- Proficiency bonus rises at 5 and 9.

**Milestones.** The DM marks a story event as a milestone (surviving a forbidden ritual, defeating a legendary creature, forming a pact, a Corruption Mark, returning from death). A milestone unlocks a specific ability, transformation, Expertise or Discipline outside the normal level schedule. The app keeps a milestone library the DM can grant from or add to.

**Level range (Decision 31).** Levels 1–12: long enough for a campaign arc, short enough to design and balance properly. Version 1 builds levels 1–5.

## Equipment, inventory, economy

Carrying is slot-based, prices are in silver, and favours count as currency. *(Decisions 40–41.)*

**Inventory slots.** A character has 10 + Bala modifier slots. A weapon, a piece of armour or a tool takes 1 slot (heavy armour and two-handed weapons take 2). Small items stack: up to 5 potions, 20 arrows or 100 coins share 1 slot. Going over the limit makes a character Burdened: speed halved, and 1 exhaustion per day of travel. On the phone the inventory is a visual grid you drag items across.

**Worn and readied.** Equipped armour, two readied weapons and one focus or charm sit in equipped slots and are usable without spending an action to retrieve them.

**Weapons (provisional list).** Each weapon has a damage die and properties (finesse, reach, thrown, two-handed, ranged, concealable). Examples: talwar, khanda, katar, lathi, spear, urumi, bow, sling, throwing discs.

**Money.** Copper, silver and gold coins (in-world names to be designed): 10 copper = 1 silver, 10 silver = 1 gold. Prices are given in silver. Regions and factions can set their own prices, and a faction's clock can raise or lower them.

**Barter and favours.** Players can trade goods, information and rumour markers. A favour owed by an NPC or spirit is tracked in the journal and can be called in later.

## Player agency, secrets and the table charter

Players can become villains and change the world permanently; the table charter makes sure that freedom never costs the rest of the table their fun. *(Decisions 06, 09, 42–43 and the player-agency requirement; charter defaults confirmed.)*

**Actions.** Players tap standard actions (Attack, Move, Cast, Use Item, Interact, Persuade, Deceive, Stealth, Investigate, Defend, Flee) or type anything. Typed actions go to the DM, who approves, sets the check and DC, marks it routine or risky, or rejects it with a reason. The app then rolls and applies the result.

**Secret actions (Decision 42).** Any action, message or note can be marked secret. Only the DM sees it, and only the acting player sees the result. When another character might notice, the DM asks them for a roll (for example Insight against Deception) without saying why. Public effects of a secret act, such as a poisoned well or a dead ruler, appear in the world when discovered, with the culprit's identity hidden until a faction learns it.

**The world answers villainy.** Nothing is blocked for being immoral. Instead: reputation shifts once the deed is known, faction clocks move, bounties appear, NPCs refuse service or offer dark work, and the land itself can remember (a poisoned river region, a cursed ruin).

**Table charter (Decision 43).** Set at a session-zero screen when the campaign is created; the DM can revisit it with the group at any time.

| Setting | Options | Default |
| --- | --- | --- |
| Player-vs-player conflict | Off / With consent / Open | Off |
| Secret actions | On / Off | On |
| My character can be killed or permanently ruined by another player | Yes / Ask me / No (each player sets their own, privately) | Ask me |
| Lines (never in this game) | Free list | Empty, filled together |
| Veils (happens offscreen only) | Free list | Empty, filled together |
| Pause button | Always on; any player can tap it anonymously | On |

"Ask me" means the DM privately asks that player for permission at the moment it matters, without saying who is acting or how. With PvP Off, the default, players can still be villains toward the world, but not toward each other's characters. A group that wants betrayal between players switches to With consent (lethal or permanent harm needs the victim's consent) or Open.

## DM tools and optional AI

The DM console on the laptop is where the world is run: everything the app automates, the DM can see and override. *(Decisions 07, 55.)*

**DM console panels.**

- **Scene:** current location, who is present, narration notes, switch between narrative and tactical mode.
- **Action queue:** incoming typed and secret actions to approve, set a DC for, or reject.
- **Party:** every character sheet, editable, with HP, injuries, exhaustion, Focus and Corruption at a glance.
- **Map:** painted map, route network editor, place and rumour editor, reveal tools for each knowledge layer.
- **Encounters:** enemy and NPC stat blocks, a quick-NPC button, tactical grid controls.
- **World:** calendar, factions, clocks, reputation, scheduled events, time-skip summaries.
- **Lore and journal:** places, people, legends with competing versions, the session log.
- **Overrides everywhere:** any roll, value or result can be edited, with a record kept in the log.

**Enemies and NPCs.** Stat blocks are deliberately short: AC, HP, speed, attack bonus and damage, two or three special abilities, a morale value (when they flee or surrender) and a faction tag.

**Optional AI (Decision 55).** Off by default. When switched on, it appears only in a DM-side panel; players never talk to it directly in version 1. It can draft NPCs and dialogue, encounters, rumours, consequences, faction reactions and time-skip summaries. Every output arrives as a suggestion card the DM accepts, edits or discards. The app is built to work with any AI provider, or none.

## Player interface and art direction

The phone opens on the character sheet; everything else is one tap away in a bottom bar. *(Decisions 08, 49, 50, 53–54.)*

**Phone layout.**

| Tab | Contents |
| --- | --- |
| Sheet (home) | Name, portrait, HP, injuries, exhaustion, Focus, Corruption; attributes; skills; abilities |
| Act | Standard action buttons, free-form text box, secret toggle, dice |
| Bag | Inventory grid, equipped items, money |
| Map | Party layer, private layer, rumours; tactical grid during fights |
| Journal | Session log, quests, personal notes, party notes, secrets, favours owed |

During a tactical fight the Act tab shows the grid and turn order automatically. Notifications are for the player's own turn, a DM request for a roll, and private messages.

**Dice (Decision 49).** The server rolls by default and every player sees the animated result. The DM can allow physical dice per campaign; players then type in their result.

**Journal (Decision 50).** The automatic log records public events. Personal notes, party notes and secrets are kept separate, and secrets are visible only to their owner and the DM.

**Visual direction (Decision 53).** Illuminated manuscript meets miniature painting, matching the cinematic intro: aged parchment, charcoal, muted gold, restrained vermilion. Ink-wash reveals for map discovery; borders and dividers drawn from architectural ornament; clear modern type for numbers and rules so the sheet stays readable on a small screen. Dark mode is the default.

**Language (Decision 54).** Interface in English, with key world terms (attributes, classes, place names) shown in Devanagari with an English subtitle. Full Hindi localisation is planned for later, so all interface text is kept in translation files from day one.

## Sessions, joining and persistence

A campaign is saved continuously; players join from a QR code with only a name, and reclaim their character on any device with a 4-digit PIN. *(Product requirements; Decisions 51–52.)*

**Group size (Decision 51).** One DM and 2–6 players; 3–5 is the design target for pacing.

**Joining (Decision 52).**

1. The DM opens a session; the laptop shows a QR code and a short session code.
2. A player scans it, types a display name, and either creates a character or picks an existing one.
3. A new character gets a 4-digit PIN. The phone remembers the player automatically; the PIN is only needed on a new device or after clearing the browser.
4. The DM can kick a player, reset a PIN, or lock the session to stop new joins.

The DM signs in with a private password. No player accounts are needed.

**Persistence.** Every change is saved as it happens. A campaign holds its world state, characters, map, factions, calendar and a full event log; a session is one sitting within it. A dropped phone reconnects to the same state. The DM can export a campaign backup file.

## Version 1 scope

Version 1 is a complete, playable table: one DM and a group can create characters, explore, talk, scheme and fight, with the world remembering what happened. Deeper simulation comes in two later phases. *(Decision 56, Confirmed.)*

| Phase | Goal | Includes |
| --- | --- | --- |
| **Version 1: the playable table** | A full session works end to end | DM password and console; QR join with PIN reconnect; table charter screen; character creation for all 6 classes and 4 ancestries, levels 1–5; character sheet with HP, injuries, exhaustion, Focus and Corruption tracks; dice with routine and risky outcome bands; button and typed actions with DM approval; secret actions; inventory slots; journal and event log; painted map with party layer and DM reveal; basic tactical grid with initiative and turns; narrative mode; calendar with manual advance and DM-set travel times; DM overrides; autosave |
| **Version 1.5: the living world** | The world moves on its own | Route network with travel events; private map layers and rumour markers; factions with clocks and reputation; time skips with summaries; seasons; Paths and Disciplines content; levels 6–12; milestone library; Corruption Marks content |
| **Version 2: the generative world** | The DM gets help building and improvising | Approved procedural generation of ruins, dungeons, shrines and encounters; optional AI suggestion panel; cloud hosting; Hindi localisation |

Each phase ends with a real playtest session before the next begins.

## Open items and next steps

The rules framework is done and the flags are settled; what remains is content to write alongside the first build steps.

**Content still to design** (needed for Version 1 unless marked):

- Abilities for each class, levels 1–5
- One starting region in detail: map, 5–8 places, routes, local folklore
- 3 starting factions with goals and clocks
- About 20 enemies and creatures drawn from the folklore layers
- Knowledge, spiritual and forbidden ability lists for levels 1–5
- The cost library for risky checks and the starting milestone library
- Final names: Tantrik (under review), month names, coin names; native-speaker check of attribute names and Vrikshaja
- 12 Paths and the Discipline sets *(Version 1.5)*
- The full fixed map of the subcontinent *(Version 1.5)*

**Technical stack (locked 2 December 2026).** React, Vite and TypeScript for the interface; Tailwind CSS; Node.js and Express with Socket.IO for real-time play; SQLite with Drizzle; Cloudflare Tunnel to expose the laptop; a QR code library. The server holds the true game state and does all rolls and rule checks. Zod validates every message, Vitest runs the tests, and the build order is in BUILD\_PLAN.md. Godot was considered and set aside for the core game: players join from a phone browser, where a web app loads faster and handles text-heavy screens better. It stays an option for later extras such as the cinematic or a big-screen map.

**Next steps.**

1. Lock the technical stack and write the build plan and a CLAUDE.md file for Claude Code.
2. Build with Claude Code in small, testable steps, starting with the session server, QR join and the character sheet.
3. Write the Version 1 content (starting region, factions, class abilities, enemies) in parallel with the build.
