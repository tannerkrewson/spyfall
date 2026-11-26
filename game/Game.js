import * as Locations from "./Locations";

const minPlayers = 3;

function requireLeader({ actor, leaderId }) {
	if (!actor || actor.id !== leaderId) throw new Error("Only the party leader can do that.");
}

function requireLobby(state) {
	if (state.location) throw new Error("Finish the current round first.");
}

function assignRoles(players, location) {
	if (location.isAllSpyLocation) {
		for (const player of players) player.role = "spy";
		return;
	}

	const spy = players[Math.floor(Math.random() * players.length)];
	spy.role = "spy";
	const roles = shuffleArray(location.roles.slice());
	const defaultRole = location.roles.at(-1);
	for (const player of players) {
		if (player !== spy) player.role = roles.pop() || defaultRole;
	}
}

function playerRecord({ id, name }) {
	return { id, name, role: null, isFirst: false, connected: true };
}

export const game = {
	title: "Spyfall",
	apiVersion: 1,
	minPlayers,
	tickRate: 1,
	createInitialState({ players }) {
		return {
			players: players.map(playerRecord),
			location: null,
			timeLeft: null,
			timePaused: false,
			currentRoundNum: 0,
			settings: { locationPack: "spyfall1", timeLimit: 8, includeAllSpy: false },
		};
	},
	actions: {
		startGame(state, context) {
			requireLeader(context);
			requireLobby(state);
			const players = state.players.filter(({ connected }) => connected);
			if (players.length < minPlayers) throw new Error("Spyfall needs at least three players.");
			const { locationPack, includeAllSpy, timeLimit } = state.settings;
			state.location = Locations.getRandomLocationFromPack(locationPack, includeAllSpy);
			players[Math.floor(Math.random() * players.length)].isFirst = true;
			assignRoles(players, state.location);
			state.timeLeft = timeLimit * 60;
			state.currentRoundNum++;
		},
		endGame(state, context) {
			requireLeader(context);
			if (!state.location) throw new Error("There is no active round.");
			state.location = null;
			state.timeLeft = null;
			state.timePaused = false;
			state.players = state.players.filter(({ connected }) => connected).map(playerRecord);
		},
		togglePause(state) {
			if (state.timeLeft > 0) state.timePaused = !state.timePaused;
		},
		setTimeLimit(state, context, minutes) {
			requireLeader(context);
			requireLobby(state);
			if (!Number.isInteger(minutes) || minutes < 0 || minutes > 60)
				throw new Error("Choose a time from 0 to 60 minutes.");
			state.settings.timeLimit = minutes;
		},
		setLocationPack(state, context, packId) {
			requireLeader(context);
			requireLobby(state);
			if (!Locations.AVAILABLE_LOCATION_PACKS.some(({ id }) => id === packId))
				throw new Error("Unknown location pack.");
			state.settings.locationPack = packId;
		},
		setIncludeAllSpy(state, context, enabled) {
			requireLeader(context);
			requireLobby(state);
			if (typeof enabled !== "boolean") throw new Error("Choose whether to allow all-spy rounds.");
			state.settings.includeAllSpy = enabled;
		},
	},
	tick(state, { dt }) {
		if (!state.timePaused && state.timeLeft > 0) {
			state.timeLeft = Math.max(0, state.timeLeft - dt);
		}
	},
	playerJoined(state, context, player) {
		const returning = state.players.find(({ id }) => id === player.id);
		if (returning) {
			returning.name = player.name;
			returning.connected = true;
			return;
		}

		const joining = playerRecord(player);
		if (state.location) {
			joining.role = state.location.isAllSpyLocation ? "spy" : state.location.roles.at(-1);
		}
		state.players.push(joining);
	},
	playerLeft(state, context, player) {
		if (state.location) {
			const leaving = state.players.find(({ id }) => id === player.id);
			if (leaving) leaving.connected = false;
		} else {
			state.players = state.players.filter(({ id }) => id !== player.id);
		}
	},
	selectView(state, viewer) {
		const me = state.players.find(({ id }) => id === viewer?.id);
		const { locationPack, includeAllSpy } = state.settings;
		return {
			me: me ?? null,
			players: state.players.map(({ id, name, isFirst, connected }) => ({
				id,
				name,
				isFirst,
				connected,
			})),
			location:
				state.location && me?.role && me.role !== "spy" ? { name: state.location.name } : null,
			locationList: Locations.getLocationListFromPack(locationPack, includeAllSpy),
			status: state.location ? "ingame" : "lobby",
			timeLeft: state.timeLeft === null ? null : Math.ceil(state.timeLeft),
			timePaused: state.timePaused,
			settings: state.settings,
			AVAILABLE_LOCATION_PACKS: Locations.AVAILABLE_LOCATION_PACKS,
			currentRoundNum: state.currentRoundNum,
		};
	},
};

// https://stackoverflow.com/a/6274381
const shuffleArray = (a) => {
	for (let i = a.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[a[i], a[j]] = [a[j], a[i]];
	}
	return a;
};
