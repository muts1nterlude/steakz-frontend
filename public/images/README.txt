Put your menu photos in this folder.

Naming rules:
- lowercase, no spaces (use hyphens): tomahawk.jpg, surf-and-turf.jpg
- JPG, PNG or WebP, ideally under 500 KB each

Then open frontend/src/pages/MenuPage.tsx, find IMAGE_OVERRIDES,
and add one line per photo:

  'Signature Dry-Aged Tomahawk': '/images/tomahawk.jpg',

The key must match the dish name in the database exactly.
Everything in this folder is served at /images/... and ships with the build.
