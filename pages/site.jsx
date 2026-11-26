import React from "react";
import { createRoot } from "react-dom/client";
import App from "./_app";
import Home from "./index";
import HowToPlay from "./how-to-play";

const root = document.getElementById("root");
createRoot(root).render(<App>{root.dataset.page === "rules" ? <HowToPlay /> : <Home />}</App>);
