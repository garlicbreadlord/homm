# HŌMM

The all-in-one home builder. You buy the land, we do the rest.

`index.html` is the whole site: type an address, pick a home, then walk through it in 3D and customize it.

## Real address data

- Address suggestions: [Photon](https://photon.komoot.io) (OpenStreetMap), no key needed.
- New York City lots: [NYC GeoSearch](https://geosearch.planninglabs.nyc) finds the tax lot, and [PLUTO](https://data.cityofnewyork.us/City-Government/Primary-Land-Use-Tax-Lot-Output-PLUTO-/64uk-42ks) gives the lot size, zoning district and historic district.
- Other places use a typical lot size until their county's parcel records are added.

## Editing

The page is built from the parts in `src/`. Run `python3 src/asm.py` from `src/` after editing (it writes the assembled page; copy it to `index.html`).
