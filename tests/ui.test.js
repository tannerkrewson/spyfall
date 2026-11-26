import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright";
import { build, preview } from "vite";
import { afterAll, beforeAll, expect, test } from "vitest";

let outDir, server, browser, base;

beforeAll(async () => {
	outDir = await mkdtemp(join(tmpdir(), "spyfall-ui-"));
	const config = { logLevel: "error", build: { outDir } };
	await build(config);
	await build({ ...config, mode: "nova" });
	server = await preview({
		logLevel: "error",
		preview: { port: 0, host: "127.0.0.1" },
		build: { outDir },
	});
	base = `http://127.0.0.1:${server.httpServer.address().port}/spyfall/`;
	browser = await chromium.launch();
}, 20_000);

afterAll(async () => {
	await browser?.close();
	await server?.close();
	if (outDir) await rm(outDir, { recursive: true, force: true });
});

test("shows legible, separated landing links at phone and desktop widths", async () => {
	for (const width of [390, 1000]) {
		const page = await browser.newPage({ colorScheme: "dark", viewport: { width, height: 800 } });
		try {
			await page.goto(base);
			const links = page.locator(".landing-actions > a");
			await links.first().waitFor();
			const heading = page.getByRole("heading", { name: "Welcome to Spyfall" });
			expect(await heading.evaluate((element) => document.activeElement === element)).toBe(false);
			const coffee = page.getByRole("img", { name: "Buy me a coffee" });
			await coffee.waitFor();
			expect(await coffee.evaluate((image) => image.complete && image.naturalWidth > 0)).toBe(true);
			const [play, rules] = await links.evaluateAll((elements) =>
				elements.map((link) => {
					const { x, y, width, height } = link.getBoundingClientRect();
					return {
						x,
						y,
						width,
						height,
						color: getComputedStyle(link).color,
						casing: getComputedStyle(link).textTransform,
					};
				}),
			);
			expect(play.color).toBe("rgb(255, 255, 255)");
			expect(rules.color).toBe("rgb(255, 255, 255)");
			expect(play.casing).toBe("none");
			expect(rules.casing).toBe("none");
			expect(play.width).toBeCloseTo(rules.width);
			expect(play.height).toBeCloseTo(rules.height);
			expect(rules.x >= play.x + play.width + 8 || rules.y >= play.y + play.height + 8).toBe(true);
			expect(Math.max(play.x + play.width, rules.x + rules.width)).toBeLessThanOrEqual(width);
		} finally {
			await page.close();
		}
	}
});

test("navigates between home and rules without replacing the dark document", async () => {
	const page = await browser.newPage({ colorScheme: "light" });
	try {
		await page.goto(base);
		await page.getByLabel("Theme").selectOption("dark");
		const navigations = [];
		await page.route("**/spyfall/**", async (route) => {
			if (route.request().isNavigationRequest()) navigations.push(route.request().url());
			await route.continue();
		});
		await page.getByRole("link", { name: "How to Play" }).click();
		await page.waitForURL("**/how-to-play.html");
		await page.getByRole("heading", { name: "How to Play Spyfall" }).waitFor();
		await page.getByRole("link", { name: "Back to Spyfall" }).click();
		await page.getByRole("heading", { name: "Welcome to Spyfall", exact: true }).waitFor();
		await page.goBack();
		await page.getByRole("heading", { name: "How to Play Spyfall" }).waitFor();
		expect(navigations).toEqual([]);
		expect(
			await page.locator("html").evaluate((root) => getComputedStyle(root).backgroundColor),
		).toBe("rgb(18, 18, 18)");

		await page.unroute("**/spyfall/**");
		await page.route("**/assets/*.js", (route) => route.abort());
		await page.reload();
		expect(await page.locator("#root").textContent()).toBe("");
		expect(
			await page.locator("html").evaluate((root) => getComputedStyle(root).backgroundColor),
		).toBe("rgb(18, 18, 18)");
	} finally {
		await page.close();
	}
});

test("theme defaults to Auto, follows system changes, and honors explicit choices", async () => {
	const page = await browser.newPage({ colorScheme: "light" });
	try {
		await page.goto(base);
		const picker = page.getByLabel("Theme");
		await picker.waitFor();
		expect(await picker.inputValue()).toBe("auto");
		await page.emulateMedia({ colorScheme: "dark" });
		await page.locator('html[data-theme="dark"]').waitFor();
		await picker.selectOption("light");
		await page.locator('html[data-theme="light"]').waitFor();
		await page.reload();
		expect(await picker.inputValue()).toBe("light");
		await picker.selectOption("auto");
		await page.locator('html[data-theme="dark"]').waitFor();
		expect(await page.evaluate(() => localStorage.getItem("spyfall:theme"))).toBeNull();
	} finally {
		await page.close();
	}
});

test("separates the lobby settings from the roster and renders translated round labels", async () => {
	const page = await browser.newPage({
		locale: "en-US",
		colorScheme: "dark",
		viewport: { width: 390, height: 800 },
	});
	try {
		await page.addInitScript(() => {
			const players = ["Ada", "Bea", "Cam"].map((name) => ({
				id: name,
				name,
				connected: true,
				isFirst: false,
			}));
			let view = {
				status: "lobby",
				players,
				currentRoundNum: 0,
				settings: { locationPack: "spyfall1", timeLimit: 8, includeAllSpy: false },
				AVAILABLE_LOCATION_PACKS: [{ id: "spyfall1", name: "Spyfall 1" }],
			};
			let update;
			const noop = () => () => {};
			const resume = sessionStorage.getItem("test-spyfall-resume");
			if (resume) view = JSON.parse(resume);
			window.nova = {
				player: players[0],
				leaderId: players[0].id,
				connectionStatus: "connected",
				defineGame() {},
				ready() {
					if (resume)
						throw Object.assign(new Error("nova.ready() is not available after the game starts."), {
							code: "already_started",
						});
				},
				players,
				onPlayerJoin: noop,
				onPlayerLeave: noop,
				onStart: noop,
				onEnd: noop,
				onConnectionChange: noop,
				onError: noop,
				state: {
					get: () => view,
					onChange: (handler) => {
						update = handler;
						return () => {};
					},
				},
				async dispatch({ type }) {
					if (type !== "startGame") throw new Error(`Unexpected action: ${type}`);
					players[0].isFirst = true;
					view = {
						...view,
						status: "ingame",
						currentRoundNum: 1,
						timeLeft: 480,
						me: { ...players[0], role: "locations.roles.movie studio.camera man" },
						location: { name: "locations.movie studio" },
						locationList: ["locations.airplane", "locations.movie studio", "All players are spies"],
					};
					sessionStorage.setItem("test-spyfall-resume", JSON.stringify(view));
					update(view);
				},
			};
		});
		await page.goto(new URL("game.html", base).href);
		const showSettings = page.getByRole("button", { name: "tap to show" });
		await showSettings.waitFor();
		expect(await showSettings.getAttribute("aria-expanded")).toBe("false");
		const header = page.locator(".status-container-header");
		const padding = () =>
			header.evaluate((element) => parseFloat(getComputedStyle(element).paddingTop));
		const collapsedPadding = await padding();
		expect(await showSettings.evaluate((element) => getComputedStyle(element).borderTopStyle)).toBe(
			"solid",
		);
		await showSettings.click();
		expect(
			await page.getByRole("button", { name: "tap to hide" }).getAttribute("aria-expanded"),
		).toBe("true");
		expect(collapsedPadding).toBeGreaterThan(await padding());
		await page.getByLabel("Location Pack:").waitFor();
		const roster = await page.locator(".lobby-player-list li").last().boundingBox();
		const settings = await page.getByRole("button", { name: "Game Settings" }).boundingBox();
		expect.soft(settings.y - roster.y - roster.height).toBeGreaterThanOrEqual(8);
		await page.getByRole("button", { name: "Start Game" }).click();
		await page.locator(".current-location-name").waitFor();
		expect.soft(await page.locator(".current-location-name").textContent()).toBe("Movie Studio");
		expect.soft(await page.locator(".current-role-name").textContent()).toBe("Camera Man");
		expect
			.soft(await page.locator(".location-list li").allTextContents())
			.toEqual(["Airplane", "Movie Studio", "All players are spies"]);
		await page.locator(".language-select").selectOption("es");
		await page
			.locator(".current-location-name")
			.getByText("Estudio de Cine")
			.waitFor({ timeout: 1000 });
		expect(await page.locator(".current-role-name").textContent()).toBe("Camarógrafo/a");
		const errors = [];
		page.on("pageerror", (error) => errors.push(error.message));
		await page.reload();
		await page.locator(".current-role-name").waitFor({ timeout: 2000 });
		expect(await page.locator(".current-role-name").textContent()).toBe("Camera Man");
		expect(await page.locator(".game-countdown").textContent()).toBe("8:00");
		expect(errors).toEqual([]);
	} finally {
		await page.close();
	}
});

test("shows the party lobby before the first game view and enables start when it arrives", async () => {
	const page = await browser.newPage({ locale: "en-US" });
	try {
		await page.addInitScript(() => {
			const players = ["Ada", "Bea"].map((name) => ({ id: name, name }));
			const noop = () => () => {};
			let view = null;
			let syncView, joined;
			window.nova = {
				players,
				player: players[0],
				leaderId: players[0].id,
				defineGame() {},
				ready() {},
				onPlayerJoin(handler) {
					joined = handler;
					return () => {};
				},
				onPlayerLeave: noop,
				onStart: noop,
				onEnd: noop,
				onConnectionChange: noop,
				onError: noop,
				state: {
					get: () => view,
					onChange(handler) {
						syncView = handler;
						return () => {};
					},
				},
			};
			window.addPartyPlayer = () => {
				const player = { id: "Cam", name: "Cam" };
				players.push(player);
				joined(player);
			};
			window.receiveLobby = () => {
				view = {
					status: "lobby",
					players: players.map((player) => ({ ...player, connected: true })),
					currentRoundNum: 0,
				};
				syncView(view);
			};
		});
		await page.goto(new URL("game.html", base).href);
		const start = page.getByRole("button", { name: "Start Game" });
		await start.waitFor();
		expect(await start.isDisabled()).toBe(true);
		expect(await page.locator(".lobby-player-list li").allTextContents()).toEqual(["Ada", "Bea"]);
		await page.evaluate(() => window.addPartyPlayer());
		await page.getByText("Cam", { exact: true }).waitFor();
		expect(await start.isDisabled()).toBe(true);
		await page.evaluate(() => window.receiveLobby());
		await page.waitForFunction(() => !document.querySelector(".btn-start").disabled);
		expect(await page.getByRole("button", { name: "Game Settings" }).isVisible()).toBe(true);
		expect(await page.getByText("Connecting to the Spyfall game…").count()).toBe(0);
	} finally {
		await page.close();
	}
});
