// The in-app guide: the rules explained before play, and the "what is this
// section?" tour of each screen. Every rule here comes from docs/GDD.md (the
// section is named on each page). Edit the wording here, not in the components.
//
// While the optional extras are off (see extras.ts) the game is the simple
// version, and pages and tour steps use their `simple` wording instead.

import { EXTRAS } from './extras.ts';

const SIMPLE = Object.values(EXTRAS).every((on) => !on);

export interface GuideTable {
  head: string[];
  rows: string[][];
}

export interface RulesPage {
  key: string;
  title: string;
  /** Optional Devanagari heading shown above the title. */
  hi?: string;
  intro: string;
  bullets?: string[];
  table?: GuideTable;
  /** Shown only on the DM console. */
  dmOnly?: boolean;
  /** Replaces parts of the page in the simple game. */
  simple?: Partial<Omit<RulesPage, 'key' | 'simple'>>;
}

const ALL_RULES_PAGES: RulesPage[] = [
  {
    key: 'welcome',
    title: 'How this game works',
    hi: 'अनलिखे लोक',
    intro:
      'A dark folklore world of stepwells, river ghats, old forts and restless spirits. One person is the DM: they describe the world and play everyone in it. Everyone else plays one character each.',
    bullets: [
      'The DM runs the game from a laptop. You play on your phone.',
      'The DM describes what is happening. You say what your character does.',
      'When the result is uncertain, the app rolls the dice for you. Nobody can fudge a roll.',
      'Nothing is blocked for being wicked. The world remembers and answers back.',
    ],
  },
  {
    key: 'character',
    simple: {
      table: {
        head: ['Attribute', 'Like', 'Used for'],
        rows: [
          ['बल Bala', 'Strength', 'Melee power, lifting, carrying'],
          [
            'फुर्ती Phurti',
            'Dexterity',
            'Agility, aim, stealth, initiative, defence',
          ],
          ['दम Dum', 'Constitution', 'HP, stamina, resisting poison'],
          ['बुद्धि Buddhi', 'Intelligence', 'Lore, scripts, investigation'],
          ['सूझ Soojh', 'Wisdom', 'Perception, insight, survival, spirits'],
          ['प्रभाव Prabhav', 'Charisma', 'Persuasion, deception, bargaining'],
        ],
      },
      bullets: [
        'Ancestry gives traits, origin gives your past life (attribute bonuses and skills), and class gives your discipline.',
        'Skills you are proficient in add your proficiency bonus: +2 at levels 1–4.',
        'You also write one secret about your character. Only the DM ever sees it.',
      ],
    },
    title: 'Your character',
    intro:
      'Every character has six attributes. Each score gives a modifier: (score − 10) ÷ 2, rounded down. A 14 gives +2; an 8 gives −1. The modifier is what gets added to your rolls.',
    table: {
      head: ['Attribute', 'Like', 'Used for'],
      rows: [
        ['बल Bala', 'Strength', 'Melee power, lifting, carrying'],
        ['फुर्ती Phurti', 'Dexterity', 'Agility, aim, stealth, initiative, defence'],
        ['दम Dum', 'Constitution', 'HP, stamina, resisting poison and exhaustion'],
        ['बुद्धि Buddhi', 'Intelligence', 'Lore, scripts, investigation'],
        ['सूझ Soojh', 'Wisdom', 'Perception, insight, survival, spirits'],
        ['प्रभाव Prabhav', 'Charisma', 'Persuasion, deception, bargaining'],
      ],
    },
    bullets: [
      'Ancestry gives traits, origin gives your past life (attribute bonuses, skills, a contact, a rumour), and class gives your discipline.',
      'Skills you are proficient in add your proficiency bonus: +2 at levels 1–4.',
      'You also write one secret about your character. Only the DM ever sees it.',
    ],
  },
  {
    key: 'roll',
    title: 'The one roll',
    intro: 'Every uncertain action is the same roll: a d20 + your attribute modifier + your proficiency (if you are trained), against a Difficulty Class (DC) the DM sets.',
    table: {
      head: ['DC', 'Meaning'],
      rows: [
        ['5', 'Very easy'],
        ['10', 'Easy'],
        ['15', 'Moderate'],
        ['20', 'Hard'],
        ['25', 'Very hard'],
        ['30', 'Nearly impossible'],
      ],
    },
    bullets: [
      'Advantage: roll two d20s and keep the higher. Disadvantage: keep the lower. They don’t stack, and one of each cancels out.',
      'Saves use the same roll: Dum against poison, Phurti to dodge, Soojh against fear and possession.',
    ],
  },
  {
    key: 'risky',
    simple: {
      table: undefined,
      title: 'Pass or fail',
      intro: 'Meet or beat the DC and you succeed. Miss it and you fail. A natural 20 is always an exceptional success, and a natural 1 is a mishap.',
      bullets: undefined,
    },
    title: 'Routine and risky checks',
    intro: 'A routine check is simply pass or fail. A natural 20 is an exceptional success; a natural 1 is a mishap. A risky check, which the DM marks, has graded results instead:',
    table: {
      head: ['Your total', 'Result'],
      rows: [
        ['Beat the DC by 10 or more', 'Exceptional success'],
        ['Meet or beat the DC', 'Success'],
        ['Miss by 1–4', 'Success at a cost'],
        ['Miss by 5 or more', 'Failure with a consequence'],
      ],
    },
    bullets: [
      'On a risky check, a natural 20 moves the result one band up and a natural 1 moves it one band down.',
      'The DM chooses the cost or consequence: lose an item, take an injury, gain exhaustion, raise an alarm, gain Corruption, or a spirit takes notice…',
      'Using an untrained skill on a risky check earns a practice mark (one per skill per session). Three marks make you proficient at your next long rest.',
    ],
  },
  {
    key: 'harm',
    simple: {
      title: 'Harm: HP and death',
      intro: 'HP is how long you can keep fighting.',
      bullets: [
        'A long rest restores all your HP.',
        'At 0 HP you fall and make a death save each turn: d20, 10 or higher succeeds. Three successes: stable. Three failures: dead. Any healing brings you back up.',
        'Death is real. Coming back is only possible through a quest, ritual or bargain, and always leaves a mark.',
      ],
    },
    title: 'Harm: HP, injuries, death',
    intro: 'Harm is tracked three ways: HP for the fight, injuries that last beyond it, and exhaustion for the toll of hardship.',
    bullets: [
      'HP is how long you can keep fighting. A long rest restores all of it.',
      'Injuries come from dropping to 0 HP, critical hits against you, and “failure with a consequence”. Minor ones heal in 3 long rests; serious ones need treatment and 10 days; permanent ones never heal on their own.',
      'At 0 HP you fall, take an injury and make a death save each turn: d20, 10 or higher succeeds. Three successes: stable. Three failures: dead. Any healing brings you back up.',
      'Death is real. Coming back is only possible through a quest, ritual or bargain, and always leaves a mark.',
    ],
  },
  {
    key: 'exhaustion',
    simple: {
      table: undefined,
      title: 'Rest',
      intro: 'Resting brings you back to strength.',
      bullets: [
        'Short rest (1 hour): spend recovery dice to regain HP.',
        'Long rest (8 hours, somewhere safe): all HP back.',
      ],
    },
    title: 'Exhaustion and rest',
    intro: 'Exhaustion runs from 0 to 6, and each stage adds to the ones before it. It comes from overcasting magic, forced marches, hunger, heat and some rituals.',
    table: {
      head: ['Stage', 'Effect'],
      rows: [
        ['1', 'Disadvantage on checks'],
        ['2', 'Speed halved'],
        ['3', 'Disadvantage on attacks and saves'],
        ['4', 'HP maximum halved'],
        ['5', 'Speed 0'],
        ['6', 'Collapse: unconscious and dying'],
      ],
    },
    bullets: [
      'Short rest (1 hour): spend recovery dice to regain HP.',
      'Long rest (8 hours, somewhere safe): all HP and Focus back, exhaustion drops by 1. Rest alone never heals injuries.',
    ],
  },
  {
    key: 'magic',
    simple: {
      title: 'Abilities',
      intro: 'Each class has its own abilities, listed on your sheet. Use them from the Act tab, and the DM decides what happens.',
      bullets: undefined,
    },
    title: 'Magic and Corruption',
    intro: 'Magic runs on Focus. Abilities cost 1–5 Focus, and a long rest restores it all. Short of Focus, you can still cast, but you gain 1 exhaustion for every 2 Focus you are short.',
    bullets: [
      'Forbidden magic skips Focus and costs Corruption instead. That is what makes it tempting.',
      'Corruption runs from 0 to 10. It measures supernatural taint, not morality: a ruthless villain can have 0.',
      'At 3, 6 and 9 Corruption you gain a Mark: a new power, a visible sign and a cost.',
      'Rest never lowers Corruption; only a cleansing quest or rite does.',
      'At 10 your character is Consumed: they become a villain the DM controls, and you make a new character.',
    ],
  },
  {
    key: 'combat',
    simple: {
      bullets: [
        'On your turn you get one Move (usually 6 squares; diagonals count as 1), one Action (attack, cast, use an item, help, dodge or anything you describe) and one Minor action (draw a weapon, drink a potion).',
        'Attack: d20 + attribute + proficiency against the target’s Armour Class (AC). A hit rolls the weapon’s damage.',
        'A natural 20 doubles the damage dice.',
        'Surrender, retreat and talking are always options, and enemies use them too.',
        'On your phone: tap a glowing square to move, tap an enemy ringed in red to attack, then End turn.',
      ],
    },
    title: 'Fights',
    intro: 'For big fights the DM switches to tactical mode: a grid on every phone, 1 square = 1.5 m. Everyone rolls initiative (d20 + Phurti) and takes turns in that order.',
    bullets: [
      'On your turn you get one Move (usually 6 squares; diagonals count as 1), one Action (attack, cast, use an item, help, dodge or anything you describe) and one Minor action (draw a weapon, drink a potion).',
      'Attack: d20 + attribute + proficiency against the target’s Armour Class (AC). A hit rolls the weapon’s damage.',
      'A natural 20 doubles the damage dice and inflicts an injury.',
      'Surrender, retreat and talking are always options, and enemies use them too.',
      'On your phone: tap a glowing square to move, tap an enemy ringed in red to attack, then End turn.',
    ],
  },
  {
    key: 'growth',
    simple: {
      title: 'Growing and gear',
      bullets: [
        'Coins: 10 copper = 1 silver, 10 silver = 1 gold. Prices are in silver.',
      ],
    },
    title: 'Growing and carrying',
    intro: 'The DM awards XP for defeating or outwitting enemies, exploring, discoveries, quests and meaningful decisions. A clever non-violent solution earns the same XP as a fight.',
    table: {
      head: ['Level', '1', '2', '3', '4', '5'],
      rows: [['XP needed', '0', '300', '900', '2,700', '6,500']],
    },
    bullets: [
      'You can carry 10 + your Bala modifier slots. Most items take 1 slot; small things stack. Go over and you are Burdened: speed halved.',
      'Coins: 10 copper = 1 silver, 10 silver = 1 gold. Prices are in silver.',
      'Favours owed by people and spirits are written in your Journal and can be called in later.',
    ],
  },
  {
    key: 'agency',
    simple: {
      title: 'The table charter',
      intro: 'Player-vs-player is Off unless the table agrees otherwise. You can be a villain towards the world, but not towards each other’s characters.',
      bullets: [
        'Privately, you choose whether your character can be killed or ruined by another player: Yes, Ask me, or No. Only the DM sees your answer.',
        'The ❚❚ pause button is always there. Anyone can tap it, and nobody sees who did.',
      ],
    },
    title: 'Secrets and the table charter',
    intro: 'Any action can be marked secret: only the DM sees it, and only you see the result. Other players may be asked for a roll without being told why.',
    bullets: [
      'Player-vs-player is Off unless the table agrees otherwise. You can be a villain towards the world, but not towards each other’s characters.',
      'Privately, you choose whether your character can be killed or ruined by another player: Yes, Ask me, or No. Only the DM sees your answer.',
      'Lines are things that never happen in this game. Veils happen off-screen only.',
      'The ❚❚ pause button is always there. Anyone can tap it, and nobody sees who did.',
    ],
  },
  {
    key: 'dm',
    simple: {
      bullets: [
        'Players send actions; you decide whether they need a roll and set the DC.',
        'You can override any number: HP, rolls, status. Every override is written in the log.',
        'You run the enemies: one click runs an enemy’s turn (it moves and attacks the nearest character).',
        'Only you see the players’ character secrets, private consent answers and your own notes.',
      ],
    },
    title: 'Your job as DM',
    intro: 'The app does the bookkeeping. You make the calls.',
    bullets: [
      'Players send actions; you decide whether they need a roll, set the DC, and mark it routine or risky.',
      'On “success at a cost” and “failure with a consequence”, you pick what it costs.',
      'You can override any number: HP, rolls, time, status. Every override is written in the log.',
      'You run the enemies: one click runs an enemy’s turn (it moves and attacks the nearest character).',
      'Only you see the players’ secrets, secret actions, private consent answers and your own notes.',
    ],
    dmOnly: true,
  },
];

export const RULES_PAGES: RulesPage[] = ALL_RULES_PAGES.map(({ simple, ...page }) => (SIMPLE && simple ? { ...page, ...simple } : page));

export interface TourStep {
  /** Matches a data-tour="…" attribute on the screen. Missing = a centred box. */
  target: string | null;
  title: string;
  text: string;
  /** Wording for the simple game, where it differs. */
  simpleText?: string;
}

const pick = (steps: TourStep[]) => steps.map(({ simpleText, ...step }) => (SIMPLE && simpleText ? { ...step, text: simpleText } : step));

export const DM_TOUR: TourStep[] = pick([
  { target: null, title: 'Your console', text: 'A quick tour of each section. You can replay it any time from the Guide button at the top.' },
  { target: 'header', title: 'Top bar', text: 'The campaign, the in-game date and whether a fight is on. If a player taps pause, a red Resume button appears here.', simpleText: "The campaign and whether a fight is on. If a player taps pause, a red Resume button appears here." },
  { target: 'session', title: 'Session', text: 'Open a session to get the QR code and the join code. Click the QR code to show it full screen. Lock joins once everyone is in, add bot players, or kick someone.' },
  { target: 'party', title: 'Party', text: 'Every character at a glance. Click a card to change HP, Focus, exhaustion, Corruption, XP or silver, add or heal injuries, give items, or reset a PIN. Rests and XP awards are at the bottom.', simpleText: "Every character at a glance. Click a card to change HP, XP or silver, give items, or reset a PIN. Rests and XP awards are at the bottom." },
  { target: 'combat', title: 'Combat', text: 'Start a fight, add enemies and roll initiative. Click a token, then a square, to place it. On an enemy’s turn, “Run this enemy’s turn” moves it and attacks. Players act from their phones.' },
  { target: 'actions', title: 'Action queue', text: 'What players want to do appears here. Ask for a roll (pick the skill, DC, routine or risky), let it just happen, or say it isn’t possible. Purple means secret.', simpleText: "What players want to do appears here. Ask for a roll (pick the skill and DC), let it just happen, or say it isn’t possible." },
  { target: 'ask', title: 'Ask for a roll', text: 'Ask one, several or all players to roll. The reason is only for you. “Secret” hides the roll from everyone except that player.', simpleText: "Ask one, several or all players to roll. The reason is only for you." },
  { target: 'rolls', title: 'Recent rolls', text: 'Every result, with the dice. When a risky check lands on “success at a cost” or “failure with a consequence”, pick the cost here.', simpleText: "Every result, with the dice." },
  { target: 'scene', title: 'Scene', text: 'The title and narration show at the top of every phone. Your private notes stay here. Narrate to the log, to everyone or to one player privately, and move time forward.', simpleText: "The title and narration show at the top of every phone. Your private notes stay here. Narrate to the log, to everyone or to one player privately." },
  { target: 'log', title: 'Log', text: 'Everything that happened, in order. The badges show who could see each line.' },
  { target: 'map', title: 'Map', text: 'Click a place to reveal it to the players, or to hide it again. Faded places are still hidden.' },
  { target: 'story', title: 'Quests and favours', text: 'Add quests and tick them off. Record who owes the party, or one character, a favour.', simpleText: "Add quests and tick them off." },
  { target: 'charter', title: 'Table charter', text: 'Player-vs-player, secret actions, physical dice, lines and veils. Agree it with the table, then confirm it. You can also see each player’s private consent answer here.', simpleText: "Player-vs-player. Agree it with the table, then confirm it. You can also see each player’s private consent answer here." },
]);

export const PLAYER_TOUR: TourStep[] = pick([
  { target: null, title: 'Your phone', text: 'A quick tour. You can replay it from the ? button at the top.' },
  { target: 'header', title: 'The scene', text: 'Where you are and the in-game date. The green dot means you are connected. The ❚❚ button pauses the game anonymously.', simpleText: "Where you are. The green dot means you are connected. The ❚❚ button pauses the game anonymously." },
  { target: 'main', title: 'Your character sheet', text: 'HP, AC, exhaustion, Corruption, attributes and skills. This is the first thing you see.', simpleText: "HP, AC, attributes and skills. This is the first thing you see." },
  { target: 'tab-act', title: 'Act', text: 'Say what you do: tap a standard action or type anything, then send it to the DM. Tick Secret to keep it between you and the DM. In a fight, this is where the grid is.', simpleText: "Say what you do: type it, or tap one of your abilities, then send it to the DM. In a fight, this is where the grid is." },
  { target: 'tab-bag', title: 'Bag', text: 'Your gear and coins. Equip weapons and armour here. Watch your slots: too much and you are Burdened.', simpleText: "Your gear and coins. Equip weapons and armour here." },
  { target: 'tab-map', title: 'Map', text: 'Places the party has discovered. The DM reveals more as you explore.' },
  { target: 'tab-journal', title: 'Journal', text: 'The story so far, quests, favours you are owed, your notes (personal, party or secret) and the table charter.', simpleText: "The story so far, quests, your notes (personal, party or secret) and the table charter." },
  { target: null, title: 'Rolling', text: 'When the DM asks for a roll, a box pops up. Tap “Roll the d20”, and everyone sees the result appear.' },
]);
