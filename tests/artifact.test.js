import { build } from "vite";
import { expect, test } from "vitest";

test("builds a self-contained Nova document within the hosted game size limit", async () => {
	const { output } = await build({ mode: "nova", logLevel: "error", build: { write: false } });
	expect(output.map(({ fileName }) => fileName)).toEqual(["game.html"]);
	const [{ source }] = output;
	expect(Buffer.byteLength(source)).toBeLessThanOrEqual(2 * 1024 * 1024);
	expect(source).toMatch(/<script\b[^>]*>/i);
	expect(source).toMatch(/<style\b[^>]*>/i);
	const markup = source.replace(/(<(?:script|style)\b[^>]*>)[\s\S]*?<\/(?:script|style)>/gi, "$1");
	expect(markup).not.toMatch(/<script\b[^>]*\bsrc=|<link\b[^>]*stylesheet/i);
});
