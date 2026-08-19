# Vendored JavaScript

Third-party browser builds, committed rather than pulled from a CDN so the
prototype keeps working offline and on Heroku with no build step.

The Prototype Kit copies `app/assets/` to `/public/`, so each file here is
served at `/public/javascripts/vendor/<name>`. Only `application.js` is added
to every page automatically — everything here is loaded by the page that needs
it, in a `{% block bodyEnd %}`.

## d3-path.min.js, d3-shape.min.js

[d3-shape](https://d3js.org/d3-shape) v3.2.0 and its only dependency,
[d3-path](https://d3js.org/d3-path) v3.1.0. ISC licence, Mike Bostock.

Used by `report-pie.js` for `d3.pie()` and `d3.arc()` — the pie layout turns a
list of counts into start and end angles, and the arc generator turns each of
those into an SVG path. 33KB together, against ~280KB for the full `d3` bundle,
which is why only these two modules are here.

Both are UMD builds and attach to `window.d3`, so **d3-path must be loaded
first** — d3-shape reads `d3.path` off the global when there is no module
loader.

To update, bump the version in `package.json` and copy the dist files across:

    npm install d3-shape@latest
    cp node_modules/d3-path/dist/d3-path.min.js app/assets/javascripts/vendor/
    cp node_modules/d3-shape/dist/d3-shape.min.js app/assets/javascripts/vendor/
