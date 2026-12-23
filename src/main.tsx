import { render } from "preact";
import { App } from "./app";
import { Root } from "./screens/Root";
import { Store } from "./store";
import "./style.css";
import "./atlas.css";
import "./map.css";
import "./guide.css";
import "./figure.css";
import "./session.css";
import "./play.css";
import "./motion.css";
import { keepUpdated } from "./update";

const app = new App(await Store.open());
await app.start();
render(<Root app={app} />, document.getElementById("app")!);
keepUpdated(app);
