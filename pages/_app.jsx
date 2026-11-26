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

export default function App({ children }) {
	const [darkModeActive, setDark] = useState(
		() => matchMedia("(prefers-color-scheme: dark)").matches,
	);
	useEffect(() => {
		document.body.classList.toggle("dark", darkModeActive);
	}, [darkModeActive]);

	return (
		<I18nProvider>
			<Page darkModeActive={darkModeActive} onThemeToggle={() => setDark(!darkModeActive)}>
				{children}
			</Page>
		</I18nProvider>
	);
}
