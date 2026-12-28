import { render } from "preact";
import { App } from "./app";
import { Root } from "./screens/Root";
import { Store } from "./store";
import "./style.css";
import "./atlas.css";
import "./map.css";
import "./guide.css";
import "./conditions.css";
import "./joint.css";
import "./diagnose.css";
import "./about.css";
import "./figure.css";
import "./session.css";
import "./play.css";
import "./pulse.css";
import "./practice.css";
import "./glossary.css";
import "./motion.css";
import { startShell } from "./shell";
import { keepUpdated, openNewest } from "./update";

await openNewest();
const app = new App(await Store.open());
await app.start();
startShell();
render(<Root app={app} />, document.getElementById("app")!);
// These screens can be drawn again from what's saved. The others may be showing something that isn't, such as a round's
// results, or a progress file that's just been chosen and is still being read in.
keepUpdated(() => !app.searching && ["today", "practice", "guides", "about"].includes(app.screen));
