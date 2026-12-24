# Security

**Using the map.** Anyone may open and explore it. The site is static files: there is no server code, database,
account, form, cookie or key. Most visitor actions stay in the page and are gone when they close it.
*Report Pothole* can save pins in this browser’s local storage; those notes never leave the device.

**Changing the map.** Only the repository owner can push. The site is published only from `main`, by the workflow in
`.github/workflows/deploy.yml`, which has read-only access to the code and uses actions pinned to exact commits.
A fork is a separate copy and cannot affect this repository or its site.

**What the page may do.** A Content Security Policy limits the explorer page to files from its own site, satellite images from Esri,
weather and air quality figures from Open-Meteo, and earthquake readings from the USGS. Street View photographs and their manifest are served from this site as well. Live Traffic and Town Potholes use local data and the IST clock; they do not open extra network hosts. The published JavaScript is a minified bundle with no source maps.
That hides casual reading of the source; it does not make a static site secret, because the browser must still download the code to run it. What comes back is used only as numbers.
GeoLibre runs in a frame that may load images from Esri, Amazon's terrain tiles and Mapterhorn, and nothing else,
so a link that points it at someone else's project file is refused. GeoLibre needs `unsafe-eval` to start;
that permission applies only to its frame, which runs only scripts served by this site.
Plug-in installs, sharing, AI and embedding services are switched off, and GeoLibre itself is checked against a pinned SHA-256 at build time.

**Headlines.** The publishing workflow reads a fixed list of news feeds every six hours. Only the headline, date and an `https` link
to that publisher's own site are kept, always shown as plain text. A feed cannot add code, images or links to other sites.

**Links to Google Maps** open in a new tab, only when clicked. No Google key or code is used on the page.

**Reporting a problem.** Use *Security → Report a vulnerability* on this repository if it is available,
or contact the owner through their GitHub profile.
