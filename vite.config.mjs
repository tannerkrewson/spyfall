import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { viteSingleFile } from "vite-plugin-singlefile";

export default defineConfig(({ mode }) => {
	const nova = mode === "nova";
	return {
		base: "/spyfall/",
		plugins: [react(), ...(nova ? [viteSingleFile()] : [])],
		publicDir: false,
		build: {
			emptyOutDir: !nova,
			rolldownOptions: { input: nova ? "game.html" : ["index.html", "how-to-play.html"] },
		},
	};
});
