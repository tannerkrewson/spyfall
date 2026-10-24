// Lightweight HTTP/game smoke test. Creates one short-lived empty game.
const assert = require("node:assert/strict");
const { once } = require("node:events");
const { io } = require("socket.io-client");
const { brotliCompressSync } = require("node:zlib");
const base = process.argv[2];
if (!base) throw new Error("Usage: node scripts/smoke-runtime.cjs http://127.0.0.1:5000");
(async () => {
	let socket;
	try {
		let html;
		for (const route of ["/", "/join", "/how-to-play"]) {
			const response = await fetch(base + route, { signal: AbortSignal.timeout(10000) });
			assert.equal(response.status, 200, route);
			const body = await response.text();
			assert.match(body, /<html/);
			if (route === "/") html = body;
		}
		const asset = html.match(/src="([^"]*\/_next\/static\/[^\"]+\.js)"/);
		assert.ok(asset, "Next.js asset found");
		assert.equal((await fetch(new URL(asset[1], base))).status, 200);
		const rejected = await fetch(base + "/new", {
			method: "POST",
			headers: { "content-type": "application/json", "content-encoding": "br" },
			body: brotliCompressSync(Buffer.from("{}")),
		});
		assert.equal(rejected.status, 415);
		const created = await fetch(base + "/new", {
			method: "POST", headers: { "content-type": "application/json" }, body: "{}",
		});
		assert.equal(created.status, 200);
		const { gameCode } = await created.json();
		assert.match(gameCode, /^[a-z]{4}$/);
		socket = io(base, { transports: ["websocket"], timeout: 5000, reconnection: false });
		await once(socket, "connect", { signal: AbortSignal.timeout(7000) });
		const state = once(socket, "gameChange", { signal: AbortSignal.timeout(7000) });
		socket.emit("joinGame", { gameCode });
		assert.ok((await state)[0].me);
		console.log("PASS: HTML, static JS, Brotli request rejection, game creation and WebSocket join/state");
	} finally {
		if (socket) socket.disconnect();
	}
})().catch((error) => { console.error(error); process.exitCode = 1; });
