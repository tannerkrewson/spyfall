import spyfall1 from "../public/static/locations/spyfall1.json";
import spyfall2 from "../public/static/locations/spyfall2.json";

const LocationPacks = [spyfall1, spyfall2];

const allSpiesLocation = {
	name: "All players are spies",
	isAllSpyLocation: true,
};

const getLocationPack = (thisPackId, includeAllSpy) => {
	const locationPack = LocationPacks.find(({ id }) => id === thisPackId);
	if (!includeAllSpy) return locationPack;
	return {
		...locationPack,
		locations: [...locationPack.locations, allSpiesLocation],
	};
};

export const getLocationListFromPack = (thisPackId, includeAllSpy) =>
	getLocationPack(thisPackId, includeAllSpy).locations.map(({ name }) => name);

export const AVAILABLE_LOCATION_PACKS = LocationPacks.map(({ id, name }) => ({
	id,
	name,
}));

export const getRandomLocationFromPack = (thisPackId, includeAllSpy) => {
	const { locations } = getLocationPack(thisPackId, includeAllSpy);
	return locations[Math.floor(Math.random() * locations.length)];
};
