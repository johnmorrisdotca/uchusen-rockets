# Put a rocket on your own site

Your page can show the same rocket as the demo, in any of six ways. The [demo](https://johnmorrisdotca.github.io/uchusen-rockets/) has a panel that copies the code for what is on the screen, or saves it as an SVG or a PNG.

| Way | When |
| --- | --- |
| CDN script and custom element | The page can run scripts. Add one script tag, an import map for three.js and the element. |
| Embed page | The page cannot run scripts. Use an iframe. |
| Module | You want the SVG from a script of your own. |
| SVG | You want the drawing itself. |
| Data URL | You want it in an `<img>`, without hosting a file. |
| Image link | You want a plain `<img>` of a file in the package. These show the three-quarter view, without flames. |

`embedCode(options, kind)` writes the snippet. `element`, `iframe`, `module`, `svg`, `data` and `link` are the kinds.

```ts
import { attributesFromOptions, embedCode, rocketFromParams, rocketToParams } from "@johnmorrisdotca/uchusen-rockets";

const options = { rocket: "starship", variant: "v3", look: "line", view: "three-quarter" };
embedCode(options, "element").includes("<uchusen-rocket"); // true
embedCode(options, "iframe").includes("embed.html"); // true
attributesFromOptions(options).rocket; // "starship"
rocketFromParams(rocketToParams(options)).view; // "three-quarter"
embedCode(options, "element").includes("importmap"); // true
embedCode(options, "link").includes("dist/assets/starship-v3.svg"); // true
```

## The embed page

For a page that cannot run scripts, use an iframe of `embed.html`. It draws what its URL describes: the query parameters are the element's attributes. `engines=on` lights the engines, as on the element.

```html
<iframe src="https://johnmorrisdotca.github.io/uchusen-rockets/embed.html?rocket=starship&variant=v3&look=line&view=three-quarter" title="Rocket" style="width:100%;max-width:480px;aspect-ratio:3 / 4;border:0"></iframe>
```

The page shows the drawing immediately, then the 3D view if the browser supports it. A painted model is fetched only when the URL has `look=painted`, and always from the same site. `phase=hot-staging` shows a phase of the flight, and `flight=1` adds the [flight controls](flight.md).

## Credits for painted rockets

Painted models keep their own licences, mostly CC BY 4.0. `embedCode` asks `check` which parts are showing and adds their credit to every painted output: the element's caption, the iframe's caption, the module, the SVG's description and the data URL. A line drawing needs no credit, and neither does a variant that this package paints itself, because no licensed model is used.

When only one part is shown, only that part is credited. A view of the ship alone does not credit the booster.

The element loads `three` only for a 3D view, and the import map in the CDN snippet names the version this package is tested with. With a bundler, install the package and `three`, and leave out the import map and the script tag. In the demo, Save PNG and Save SVG save what is on the screen and print the credit next to the button. Keep that credit with a painted rocket.
