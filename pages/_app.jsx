import React, { useEffect, useState } from "react";
import Page from "../components/Page";
import { I18nProvider } from "../locales";

import "@fontsource/open-sans/latin-400.css";
import "@fontsource/raleway/latin-400.css";
import "@fontsource/raleway/latin-500.css";
import "../styles/sanitize.css";
import "skeleton-css/css/skeleton.css";
import "../styles/styles.scss";
import "../styles/dark.scss";

const themeKey = "spyfall:theme";

function readTheme() {
	try {
		const saved = localStorage.getItem(themeKey);
		if (saved === "dark" || saved === "light") return saved;
	} catch {
		// Storage may be unavailable in embedded frames.
	}
	return "auto";
}

export default function App({ children }) {
	const [theme, setTheme] = useState(readTheme);

	useEffect(() => {
		const system = matchMedia("(prefers-color-scheme: dark)");
		const apply = () => {
			document.documentElement.dataset.theme =
				theme === "auto" ? (system.matches ? "dark" : "light") : theme;
		};
		apply();
		if (theme !== "auto") return;
		system.addEventListener("change", apply);
		return () => system.removeEventListener("change", apply);
	}, [theme]);

	function changeTheme(value) {
		setTheme(value);
		try {
			if (value === "auto") localStorage.removeItem(themeKey);
			else localStorage.setItem(themeKey, value);
		} catch {
			// The selected theme still applies in this frame.
		}
	}

	return (
		<I18nProvider>
			<Page theme={theme} onThemeChange={changeTheme}>
				{children}
			</Page>
		</I18nProvider>
	);
}
