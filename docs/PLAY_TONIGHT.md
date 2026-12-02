# Playing tonight

## 1. Start the game (on the laptop)

Double-click **`Play.bat`** in the project folder. It opens its own window and
starts the game. Keep that window open while you play: closing it (or the laptop
going to sleep) stops the game. The game does not depend on Claude, so closing
Claude is fine.

Or open a terminal in the project folder and run:

```
npm run play
```

Wait for this line (it takes about 10 seconds):

```
Public address: https://something-something.trycloudflare.com
```

Keep that terminal open all game. Closing it ends the game. **Ctrl+C** stops the game safely, and everything is saved.

The address changes every time you start the game. That's fine: the QR code always uses the current one.

## 2. Open the DM console

On the laptop, open **http://localhost:3000/dm** and sign in with your DM password.

To change the password, stop the game, then run `npm run dm-password -- yourpassword`, then start it again.

## 3. Let the players in

1. Click **Open session 1**. A QR code and a 5-letter code appear.
2. Click the QR code to show it full screen. Players scan it with their phone camera.
3. They type their name, then make a character (7 short steps).
4. Each player gets a **4-digit PIN**. They should write it down: it lets them take up the character again on another phone.

### Bots

Click **+ Bot player** once per bot. Each bot makes its own character, picking a class the party doesn't have yet. Bots:
- answer the rolls you ask for;
- take their own turns in combat (move towards the nearest enemy and attack).

## 4. Running the game

| You want to… | Do this on the DM console |
|---|---|
| Set the scene | **Scene** panel: title and narration show on every phone. Your private notes are only for you. |
| Tell one player something privately | **Narrate to the log**, pick their name, then **Tell privately** |
| Ask for a roll | **Ask for a roll**: who, which skill, DC, routine or risky, then **Ask for the roll** |
| Rule on a player's action | **Action queue**: **Ask for this roll**, **It just happens** (type the outcome) or **Not possible** |
| Pick the cost on a "success at a cost" | **Recent rolls**: click a cost from the list, or write your own |
| Fix any number (HP, XP, exhaustion…) | **Party**: click a character card to open the controls |
| Rest, or give XP | Buttons under the party list |
| Show a place on the map | **Map**: click a place to reveal it (or hide it again) |
| Start a fight | **Start a fight**, add enemies, **Roll initiative** |
| Run an enemy's turn | When it's the enemy's turn, click **Run this enemy's turn** (it moves and attacks) |
| Move a token | Click the token, then click a square |
| Damage, heal or add a condition | Click the token, then use the boxes under the grid |
| Skip a stuck turn | **Next turn →** |

Players do everything on their phone: they roll when asked, send actions from the **Act** tab (with a **Secret** switch), and in a fight tap a glowing square to move and tap an enemy ringed in red to attack.

If a phone drops or reloads, it comes back to the same place. If a player changes phones, they join again and choose **Play an existing character (PIN)**.

## If something goes wrong

- **A phone can't open the link:** make sure they scanned the *current* QR code (the address changes each time you start the game).
- **Your laptop browser can't open the public link:** your laptop's internet settings can take a minute to learn a brand-new address. Use http://localhost:3000/dm on the laptop. Phones are fine.
- **"No DM password is set":** run `npm run dm-password -- yourpassword`, then start the game again.
- **Start over with a fresh world:** **Campaigns → New campaign** on the DM console. The old campaign stays saved.

## Known limits of this prototype

- Classes, ancestries, origins, abilities, enemies and items are **placeholder content** (marked in `shared/content/`). The GDD doesn't list them in full yet.
- Interface text is written in English inside the code. It isn't in translation files yet (GDD Decision 54).
- The map is a simple parchment sketch, with no uploaded map images yet.
- Version 1.5 features (factions, routes, rumours, time skips) are not in.
