---
name: talent-face
description: Finds where the face is in a talent's artwork and adds the line to src/data/faces.yaml. Use when adding or changing a talent's image, when the build says a talent "has an image but no face", or when a face sits off centre in a frame with several talents.
compatibility: Needs Node 26, the project's dependencies (yarn install) and network access to the official image.
---

# Talent face

A frame with several talents lines their faces up, so every `image` in `src/data/talents.yaml` needs three numbers in `src/data/faces.yaml`:

```yaml
airani-iofifteen: { x: 53, eyes: 16, chin: 21 }
```

All three are percentages of the artwork's **width**, measured from its top left corner.

```
|<------------ 100 ------------>|
|             .---.             |
|            ( o o )  <- eyes   |    x      halfway between the two eyes
|             \ - /             |    eyes   height of the middle of the eyes
|              \_/    <- chin   |    chin   height of the very tip of the jaw,
|               x               |           where its outline closes
```

**The chin is lower than it looks.** The usual mistake is to stop on the skin between the mouth and the jaw's outline. Follow the outline down from each ear: the tip is where the two sides meet, and under it starts the neck, usually in a darker shade.

- **Tilted head:** take `x` and `eyes` halfway between the two eyes, even when the chin falls to one side.
- **Eye closed or behind hair:** put it where the other eye and the tilt say it is.
- **Collar or hand over the chin:** carry the two sides of the jaw on until they meet.

An assistant follows the same steps as a person. A person who would rather click than type can open [tools/face.html](../../../tools/face.html) instead. An assistant that can't open images asks the person to use that page.

## Steps

Run these from the repository root, with the talent's `image` already in `talents.yaml`. The numbers in the commands are examples: use yours.

1. Draw the whole artwork, then open `.tmp/face/TALENT-ID.png`. Read **roughly** where `x` and `eyes` are.

   ```
   node .agents/skills/talent-face/scripts/face.mjs TALENT-ID
   ```

2. Draw the face up close with those two numbers, then open `.tmp/face/TALENT-ID-close.png`. Read `x`, `eyes` and `chin` from this one, to half a unit. There is a line at every unit, numbered every two: right of a vertical line, above a horizontal one.

   ```
   node .agents/skills/talent-face/scripts/face.mjs TALENT-ID 53 16
   ```

3. Preview all three, then open `.tmp/face/TALENT-ID-preview.png`. On the left is the portrait as the site frames it; on the right, the face up close with red lines exactly on your numbers.

   ```
   node .agents/skills/talent-face/scripts/face.mjs TALENT-ID 53 16 21
   ```

4. Judge the picture on the right. It is right when all of these are true:

   - the upper red line crosses the eyes
   - the lower red line sits on the dark outline at the tip of the jaw, with **no skin of the face below it** (the shade under the outline is neck)
   - the vertical line runs between the eyes

   Otherwise fix the numbers and preview again. Keep going until it is right.

   | On the right | Change |
   | --- | --- |
   | eyes below the upper line | a bigger `eyes` |
   | some chin below the lower line | a bigger `chin` |
   | a gap between the jaw and the lower line | a smaller `chin` |
   | both eyes sit right of the vertical line | a bigger `x` |

   For the opposite case of `eyes` and `x`, use a smaller number.

   Once all three are true, preview once more with `chin` half a unit bigger. If the line still touches the outline, keep the bigger number; if it has left it, keep the one you had.

5. Add the line printed for the numbers you kept to `src/data/faces.yaml`, in the same order as `talents.yaml`.

6. Delete the pictures. They are copies of official artwork, so they never go into a commit.

   ```
   node .agents/skills/talent-face/scripts/face.mjs --clean
   ```
