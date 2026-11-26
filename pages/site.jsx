import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import App from "./_app";
import Home from "./index";
import HowToPlay from "./how-to-play";

const isRulesPage = () => window.location.pathname.endsWith("/how-to-play.html");

function Site() {
	const [rules, setRules] = useState(isRulesPage);
	const focusHeading = useRef(false);

	useEffect(() => {
		const onPopState = () => {
			focusHeading.current = true;
			setRules(isRulesPage());
		};
		window.addEventListener("popstate", onPopState);
		return () => window.removeEventListener("popstate", onPopState);
	}, []);

	useEffect(() => {
		document.title = rules ? "How to Play Spyfall" : "Spyfall";
		if (focusHeading.current) {
			focusHeading.current = false;
			document.querySelector("main h1, main h3")?.focus({ preventScroll: true });
		}
	}, [rules]);

	function navigate(event) {
		if (
			event.defaultPrevented ||
			event.button !== 0 ||
			event.metaKey ||
			event.ctrlKey ||
			event.shiftKey ||
			event.altKey
		)
			return;
		event.preventDefault();
		focusHeading.current = true;
		window.history.pushState(null, "", event.currentTarget.href);
		setRules(isRulesPage());
		window.scrollTo(0, 0);
	}

	return (
		<App>
			<main>{rules ? <HowToPlay navigate={navigate} /> : <Home navigate={navigate} />}</main>
		</App>
	);
}

createRoot(document.getElementById("root")).render(<Site />);
