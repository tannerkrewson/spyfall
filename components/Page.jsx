import React from "react";
import { useCurrentLocale } from "../locales";
import LanguageSelector from "./LanguageSelector";
import Footer from "./Footer";

const Page = ({ children, theme, onThemeChange }) => {
	const lang = useCurrentLocale();
	const dir = ["ar", "fa", "he"].includes(lang) ? "rtl" : "ltr";
	return (
		<div dir={dir} className={`container dir-${dir} lang-${lang}`}>
			<div className="main-content">
				{children}
				<hr />
				<div className="theme-control">
					<label>
						<span>Theme</span>
						<select value={theme} onChange={(event) => onThemeChange(event.target.value)}>
							<option value="auto">Auto</option>
							<option value="light">Light</option>
							<option value="dark">Dark</option>
						</select>
					</label>
				</div>
				<LanguageSelector />
				<Footer />
			</div>
		</div>
	);
};

export default Page;
