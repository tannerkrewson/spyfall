import { createContext, createElement, useContext, useEffect, useState } from "react";

const files = import.meta.glob("./*.i18n.json", { eager: true, import: "default" });
const LocaleContext = createContext({ locale: "en", setLocale: (_locale: string) => {} });

type Messages = { [key: string]: string | Messages };

function messages(locale: string) {
	return files[`./${locale}.i18n.json`] as Messages | undefined;
}

export function I18nProvider({ children }) {
	const [locale, setLocale] = useState(() => {
		const browserLocale = navigator.language;
		const choices = [browserLocale, browserLocale.split("-")[0]];
		return choices.find(messages) ?? "en";
	});
	useEffect(() => {
		document.documentElement.lang = locale;
	}, [locale]);
	return createElement(LocaleContext.Provider, { value: { locale, setLocale } }, children);
}

export const useCurrentLocale = () => useContext(LocaleContext).locale;
export const useChangeLocale = () => useContext(LocaleContext).setLocale;

function lookup(catalog: Messages | undefined, key: string): string | undefined {
	let value: string | Messages | undefined = catalog;
	for (const segment of key.split(".")) {
		if (typeof value !== "object" || !Object.hasOwn(value, segment)) return;
		value = value[segment];
	}
	return typeof value === "string" ? value : undefined;
}

export function useI18n() {
	const current = messages(useCurrentLocale());
	const fallback = messages("en");
	return (key: string) => lookup(current, key) ?? lookup(fallback, key) ?? key;
}
