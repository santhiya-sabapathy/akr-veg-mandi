import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";
import { firstRoute } from "./router";

firstRoute().then((first) => createRoot(document.getElementById("root")).render(<App first={first} />));
