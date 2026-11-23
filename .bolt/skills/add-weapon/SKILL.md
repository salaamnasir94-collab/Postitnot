---
name: add-weapon
description: Add, change, or remove a weapon in this rage game end to end, keeping the game, shop, sound, visuals, and server purchase records in sync. Use whenever the user asks to add a weapon, gun, explosive, tool, or item to the game or shop, to rename or reprice one, or to remove one, even if they don't say "weapon" (for example "add a flamethrower", "make a bazooka", "new item for the shop", "put a sword in the store").
---

# Add or Change a Weapon

A weapon is not one entry in one file. It is spread across the game data, the type definitions, the sound system, the in-room visuals, and the server's purchase catalog. Missing any one of these produces a visible bug: a weapon that cannot be bought, a purchase that grants nothing, a weapon with no sound, or a price the customer sees that differs from the price they pay.

Work through every place below in order. Do not stop after the first file.

## 1. Define the weapon in the game data

Add the entry to the weapon list in the game data file. Every weapon needs:
- a unique lowercase, hyphenated `id`
- a `name` the player sees
- an `icon` from the icon set already used by the app
- a `mode` describing how it behaves in the room (reuse an existing mode when the behavior matches, e.g. an explosive reuses the existing explosion mode)
- a `sound` id that exists in the sound system
- a `description` in one short, funny line, matching the tone of the other weapons
- `ammoCost`, `premium`, `price`, `priceLabel`, and `power`

Price rules: free weapons use `premium: false`, `price: 0`, `priceLabel: "Free"`. Paid weapons set `price` in cents and `priceLabel` to the same amount formatted as dollars (`299` and `"$2.99"`). Keep these two numbers identical, because the shop displays one and the server charges the other.

Place the entry in the matching section comment (free, ammo-based, premium) so the list stays readable.

## 2. Register the id and mode in the type definitions

Add the new `id` to the weapon id union and, if you introduced a new `mode`, to the tool mode union. TypeScript will flag any mismatch, so the build is the check here. Do not use a string cast to get around it.

## 3. Add its sound

Add a case for the new `sound` id in the sound system, following the pattern of an existing case. If the sound already exists, reuse it and say so in your summary.

## 4. Add its in-room visual when it needs one

If the `mode` is new, add the behavior where the room handles weapon modes, and add any sprite or effect in the weapon sprite and weapon effect components. If the mode is reused, no visual work is needed. Ask the user how the weapon should look only when they haven't described it and it does not match an existing look.

## 5. Add it to the server purchase catalog

Add the id, price in cents, and display name to the weapon section of the catalog in the checkout function. Prices are authoritative on the server: the client sends only the id, so a weapon missing here cannot be bought at all. Use the same cents value as the game data.

## 6. Add it to the grant list

Add the id to the weapon grant list in the verification function, with an empty object (weapons grant no ammo). A purchase is only applied when the id is present here, so this is the step most often forgotten.

## 7. Bonus lists (only when asked)

Contact-bonus and referral-bonus weapons are separate lists in the game data. Add the new id only when the user asks for it as a reward. Do not add it by default, because it changes what players receive for free.

## 8. Remove a weapon the same way

To remove a weapon, delete it from every place above, including the bonus lists. Do not leave orphan ids in the server catalog or grant list, because they cause a purchase to succeed for something the shop no longer shows. Existing purchases are kept; tell the user that anyone who already owns it keeps it.

## 9. Verify

Run the production build and fix any failure it reports. Then search the source for the new id and confirm it appears in each place above, and that no id is left in one list but not another. Explain the result in plain language to the user.

## Why this matters

The shop, the room, and the server each keep their own copy of the same facts. When a copy is missing or stale, the failure is silent: the player pays and gets nothing, or sees one price and is charged another. Checking every place each time is what keeps these in agreement.

## Example

User: "Add a flamethrower to the shop for $2.49, premium, power 6."

Add a premium entry with `price: 249` and `priceLabel: "$2.49"`, reuse an existing fire-related sound and mode if one fits, add the id to the type unions, add it to the server catalog at `249` cents, add it to the grant list, build, then confirm all four places match.
