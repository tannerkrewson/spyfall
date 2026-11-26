import { afterEach, expect, test, vi } from "vitest";
import { game } from "../game/Game";

const players = [
	{ id: "a", name: "Ada" },
	{ id: "b", name: "Bill" },
	{ id: "c", name: "Chris" },
];
const leader = { actor: players[0], leaderId: "a" };
const other = { actor: players[1], leaderId: "a" };

afterEach(() => vi.restoreAllMocks());

test("plays, pauses, resumes and resets a round across a serialized state handoff", () => {
	const state = game.createInitialState({ players });
	game.actions.setTimeLimit(state, leader, 1);
	game.actions.startGame(state, leader);
	expect(state.players.filter(({ role }) => role === "spy")).toHaveLength(1);
	expect(state.players.filter(({ isFirst }) => isFirst)).toHaveLength(1);
	expect(game.selectView(state, players[0]).locationList).toContain(state.location.name);
	game.tick(state, { dt: 17 });
	game.actions.togglePause(state);
	game.tick(state, { dt: 10 });
	expect(state.timeLeft).toBe(43);

	const restored = JSON.parse(JSON.stringify(state));
	game.actions.togglePause(restored);
	game.tick(restored, { dt: 60 });
	expect(restored.timeLeft).toBe(0);
	game.actions.endGame(restored, { actor: players[1], leaderId: "b" });
	expect(restored.players.every(({ role }) => role === null)).toBe(true);
	game.actions.setLocationPack(restored, leader, "spyfall2");
	game.actions.setIncludeAllSpy(restored, leader, true);
	vi.spyOn(Math, "random").mockReturnValue(0.99999);
	game.actions.startGame(restored, leader);
	expect(restored.currentRoundNum).toBe(2);
	expect(restored.players.every(({ role }) => role === "spy")).toBe(true);
});

test("only reveals each player's role and hides the location from spies", () => {
	const state = game.createInitialState({ players });
	game.actions.startGame(state, leader);
	for (const player of state.players) {
		const view = game.selectView(state, player);
		expect(view.me.role).toBe(player.role);
		expect(view.players.every((entry) => !Object.hasOwn(entry, "role"))).toBe(true);
		expect(view.location).toEqual(player.role === "spy" ? null : { name: state.location.name });
	}
	expect(game.selectView(state, { id: "unknown" }).location).toBeNull();
});

test("distinguishes players with the same name and restores a returning player's seat", () => {
	const party = [players[0], { ...players[1], name: players[0].name }, players[2]];
	const state = game.createInitialState({ players: party });
	game.actions.startGame(state, leader);
	const originalRole = game.selectView(state, party[1]).me.role;
	game.playerLeft(state, {}, party[1]);
	expect(game.selectView(state, party[1]).me.connected).toBe(false);
	game.playerJoined(state, {}, { ...party[1], name: "Bea" });
	game.playerJoined(state, {}, { ...party[1], name: "Bea" });
	expect(state.players).toHaveLength(3);
	expect(game.selectView(state, party[1]).me).toMatchObject({
		role: originalRole,
		connected: true,
		name: "Bea",
	});
	const late = { id: "d", name: "Drew" };
	game.playerJoined(state, {}, late);
	expect(game.selectView(state, late).me.role).toBe(state.location.roles.at(-1));
});

test("rejects invalid settings and prevents non-leaders from starting rounds", () => {
	const state = game.createInitialState({ players });
	expect(() => game.actions.startGame(state, other)).toThrow("party leader");
	expect(() => game.actions.setTimeLimit(state, leader, -1)).toThrow("0 to 60");
	expect(() => game.actions.setLocationPack(state, leader, "bad")).toThrow("Unknown location pack");
	expect(() => game.actions.setIncludeAllSpy(state, leader, "false")).toThrow();
	game.playerLeft(state, {}, players[2]);
	expect(() => game.actions.startGame(state, leader)).toThrow("at least three");
});
