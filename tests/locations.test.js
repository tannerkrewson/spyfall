import { expect, test } from "vitest";
import en from "../locales/en.i18n.json";
import spyfall1 from "../public/static/locations/spyfall1.json";
import spyfall2 from "../public/static/locations/spyfall2.json";

const lookup = (key) => key.split(".").reduce((node, segment) => node?.[segment], en);

const packs = [spyfall1, spyfall2];

test("every location and role in the packs has an English string", () => {
	const missing = packs.flatMap((pack) =>
		pack.locations.flatMap((location) =>
			[location.name, ...location.roles].filter((key) => typeof lookup(key) !== "string"),
		),
	);
	expect(missing).toEqual([]);
});

test("every location has at least one role", () => {
	for (const pack of packs) {
		for (const { name, roles } of pack.locations) {
			expect(roles.length, name).toBeGreaterThan(0);
		}
	}
});
