import React from "react";
import { useCurrentLocale } from "../locales";
import LanguageSelector from "./LanguageSelector";
import Footer from "./Footer";

const Page = ({ children, compact, onThemeToggle, darkModeActive }) => {
	const lang = useCurrentLocale();
	const dir = ["ar", "fa", "he"].includes(lang) ? "rtl" : "ltr";
	return (
		<div dir={dir} className={`container dir-${dir} lang-${lang}`}>
			<div className="main-content">
				{children}
				<hr />
				<button className="btn-small" onClick={onThemeToggle} style={{ marginBottom: "1.5em" }}>
					Switch to {darkModeActive ? "Light" : "Dark"} Mode
				</button>
				{!compact && <LanguageSelector />}
				<Footer />
			</div>
		</div>
	);
};

export default Page;
