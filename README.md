# HŌMM

The all-in-one home builder. Have land? See your home on it in 60 seconds.

`index.html` is the whole site: type an address, pick a home, then walk through it in 3D and customize it.

## Real address data

- Address suggestions: [Photon](https://photon.komoot.io) (OpenStreetMap), no key needed.
- New York City lots: [NYC GeoSearch](https://geosearch.planninglabs.nyc) finds the tax lot, and [PLUTO](https://data.cityofnewyork.us/City-Government/Primary-Land-Use-Tax-Lot-Output-PLUTO-/64uk-42ks) gives the lot size, zoning district and historic district.
- Other places use a typical lot size until their county's parcel records are added.

## Editing

The page is built from the parts in `src/`. Run `python3 src/asm.py` after editing; it writes `index.html`.

## Going live (two free steps)

1. **Turn on the website.** On GitHub, open this repository, then Settings, then Pages. Under "Build and deployment" pick "Deploy from a branch", choose `main` and `/ (root)`, and save. After a minute the site is at `https://garlicbreadlord.github.io/homm/`. Address lookups and share links only work there, not in the Claude preview.
2. **Receive waitlist sign-ups and reservations.** Right now the forms only save on the visitor's own device. Make a free form at [Formspree](https://formspree.io) (sign up, then "New form"). It gives you a link like `https://formspree.io/f/abcdwxyz`. Paste it between the quotes on the `FORM_URL` line at the top of `src/extra.js`, run `python3 src/asm.py`, and push. Each sign-up then arrives in your email and in the Formspree dashboard. The free plan has a monthly cap (see [formspree.io/plans](https://formspree.io/plans)).

Each sign-up sends: kind (`waitlist` or `reserve`), name, email, where they want to build, whether they own land, what they want to build, when, and for reservations the address, style, estimated total and a link to their design.
