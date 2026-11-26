import { createContext, createElement, useContext, useState } from "react";

const files = import.meta.glob("./*.i18n.json", { eager: true, import: "default" });
const LocaleContext = createContext({ locale: "en", setLocale: (_locale: string) => {} });

function messages(locale: string) {
	return files[`./${locale}.i18n.json`] as Record<string, string | Record<string, string>>;
}

export function I18nProvider({ children }) {
	const [locale, setLocale] = useState(() => {
		const browserLocale = navigator.language;
		const choices = [browserLocale, browserLocale.split("-")[0]];
		return choices.find(messages) ?? "en";
	});
	return createElement(LocaleContext.Provider, { value: { locale, setLocale } }, children);
}

export const useCurrentLocale = () => useContext(LocaleContext).locale;
export const useChangeLocale = () => useContext(LocaleContext).setLocale;

export function useI18n() {
	const current = messages(useCurrentLocale());
	const fallback = messages("en");
	return (key: string) => {
		const lookup = (catalog) => key.startsWith("ui.") ? catalog?.ui?.[key.slice(3)] : catalog?.[key];
		return lookup(current) ?? lookup(fallback) ?? key;
	};
}
