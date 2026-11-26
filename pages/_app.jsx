import React, { useState } from "react";
import Page from "../components/Page";
import { I18nProvider } from "../locales";

import "@fontsource/open-sans/latin-400.css";
import "@fontsource/raleway/latin-400.css";
import "@fontsource/raleway/latin-500.css";
import "../styles/sanitize.css";
import "skeleton-css/css/skeleton.css";
import "../styles/styles.scss";
import "../styles/dark.scss";

export default function App({ children, compact }) {
	const [darkModeActive, setDark] = useState(
		() => document.documentElement.dataset.theme === "dark",
	);

	function toggleTheme() {
		const dark = !darkModeActive;
		const theme = dark ? "dark" : "light";
		document.documentElement.dataset.theme = theme;
		setDark(dark);
		try {
			localStorage.setItem("spyfall:theme", theme);
		} catch {
			// The theme still applies in frames where storage is unavailable.
		}
	}

	return (
		<I18nProvider>
			<Page compact={compact} darkModeActive={darkModeActive} onThemeToggle={toggleTheme}>
				{children}
			</Page>
		</I18nProvider>
	);
}
