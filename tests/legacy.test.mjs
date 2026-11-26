import { createServer } from "node:http";
import { once } from "node:events";
import express from "express";
import { Server } from "socket.io";
import { io } from "socket.io-client";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import Spyfall from "../server/Spyfall.js";
import routes from "../routes/index.js";

let server, sockets, base;
const event = (socket, name) =>
	once(socket, name, { signal: AbortSignal.timeout(2000) }).then(([value]) => value);

beforeEach(async () => {
	const app = express();
	const http = createServer(app);
	server = new Server(http);
	app.io = server;
	app.spyfall = new Spyfall(false);
	routes(app);
	sockets = [];
	http.listen(0, "127.0.0.1");
	await once(http, "listening");
	base = `http://127.0.0.1:${http.address().port}`;
});

afterEach(async () => {
	sockets.forEach((socket) => socket.disconnect());
	await server.close();
	vi.useRealTimers();
	vi.restoreAllMocks();
});

async function createRoom() {
	const response = await fetch(base + "/new", { method: "POST" });
	expect(response.ok).toBe(true);
	return (await response.json()).gameCode;
}

async function join(gameCode, name, previousName) {
	const socket = io(base, { transports: ["websocket"], reconnection: false });
	sockets.push(socket);
	await event(socket, "connect");
	const joined = event(socket, "gameChange");
	socket.emit("joinGame", { gameCode, previousName });
	const state = await joined;
	if (state.me.name !== name) await change(socket, "name", name);
	return socket;
}

async function change(socket, type, payload) {
	const state = event(socket, "gameChange");
	socket.emit(type, payload);
	return state;
}

test("plays two rounds, pauses and expires the timer, and restores a returning player", async () => {
	const code = await createRoom();
	const ada = await join(code, "Ada");
	const bill = await join(code, "Bill");
	await join(code, "Chris");
	await change(ada, "setTimeLimit", 1);
	vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] });
	const round = await change(ada, "startGame");
	expect(round.status).toBe("ingame");
	expect(round.players.filter((player) => player.role === "spy")).toHaveLength(1);
	expect(round.players.filter((player) => player.isFirst)).toHaveLength(1);
	expect(round.locationList).toContain(round.location.name);
	expect((await change(ada, "togglePause")).timePaused).toBe(true);
	vi.advanceTimersByTime(10_000);
	expect((await change(ada, "togglePause")).timeLeft).toBe(60);
	vi.advanceTimersByTime(60_000);
	const disconnected = event(ada, "gameChange");
	bill.disconnect();
	expect((await disconnected).timeLeft).toBe(0);
	const returning = await join(code, "Bill", "Bill");
	const ended = await change(returning, "endGame");
	expect(ended.players.every((player) => player.role === null)).toBe(true);
	await change(ada, "setLocationPack", "spyfall2");
	await change(ada, "setIncludeAllSpy", true);
	vi.spyOn(Math, "random").mockReturnValue(0.99999);
	const next = await change(ada, "startGame");
	expect(next.currentRoundNum).toBe(2);
	expect(next.settings.locationPack).toBe("spyfall2");
	expect(next.players.every((player) => player.role === "spy")).toBe(true);
});

test("a repeated name submission keeps the same player ready", async () => {
	const code = await createRoom();
	const ada = await join(code, "Ada");
	const state = await change(ada, "name", "Ada");
	expect(state.me.name).toBe("Ada");
	expect(state.status).toBe("lobby-ready");
	const bill = await join(code, "Bill");
	const rejected = event(bill, "badName");
	const duplicate = change(bill, "name", "Ada");
	await rejected;
	expect((await duplicate).players.filter((player) => player.name === "Ada")).toHaveLength(1);
});
