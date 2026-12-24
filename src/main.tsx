import { render } from "preact";
import { App } from "./app";
import { Root } from "./screens/Root";
import { Store } from "./store";
import "./style.css";
import "./atlas.css";
import "./map.css";
import "./guide.css";
import "./conditions.css";
import "./about.css";
import "./figure.css";
import "./session.css";
import "./play.css";
import "./motion.css";
import { startShell } from "./shell";
import { keepUpdated, openNewest } from "./update";

await openNewest();
const app = new App(await Store.open());
await app.start();
startShell();
render(<Root app={app} />, document.getElementById("app")!);
// The main screens can be drawn again from what's saved. The others may be showing something that isn't, such as a round's results.
keepUpdated(() => !app.searching && ["today", "practice", "progress", "guides", "about"].includes(app.screen));
