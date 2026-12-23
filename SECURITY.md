# Security

**Using the map.** Anyone may open and explore it. The site is static files: there is no server code, database,
account, form, cookie or key. Anything a visitor does happens only in their own browser and is gone when they close it.

**Changing the map.** Only the repository owner can push. The site is published only from `main`, by the workflow in
`.github/workflows/deploy.yml`, which has read-only access to the code and uses actions pinned to exact commits.
A fork is a separate copy and cannot affect this repository or its site.

**What the page may do.** A Content Security Policy limits the explorer page to files from its own site and satellite images from Esri.
GeoLibre runs in a frame that may load images from Esri, Amazon's terrain tiles and Mapterhorn, and nothing else,
so a link that points it at someone else's project file is refused. GeoLibre needs `unsafe-eval` to start;
that permission applies only to its frame, which runs only scripts served by this site.
Plug-in installs, sharing, AI and embedding services are switched off, and GeoLibre itself is checked against a pinned SHA-256 at build time.

**Reporting a problem.** Use *Security → Report a vulnerability* on this repository if it is available,
or contact the owner through their GitHub profile.
