# Mix tongue twisters into SpeakRacer

## What will change
- Add all 437 non-empty uploaded lines to the app’s built-in excerpt collection.
- Label these entries “Tongue twister” wherever the current author is shown.
- Keep the existing random selection, shuffle, and race-again behavior, so quotes and tongue twisters share one random pool.

## Verification
- Confirm the combined pool contains all existing quotes plus all uploaded tongue twisters.
- Check that shuffle can display a tongue twister and that the preview still builds cleanly.

## Technical details
- Store the uploaded lines as a JSON string list and merge them with the existing quote data in the shared quote module.
- Ignore blank lines and remove exact duplicate tongue-twister lines if any are present.
