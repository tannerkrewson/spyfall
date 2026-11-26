import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import App from "./_app";
import InGame from "../components/InGame";
import Lobby from "../components/Lobby";
import { game } from "../game/Game";

const nova = window.nova;
nova?.defineGame(game);

function Spyfall() {
	const [state, setState] = useState(() => nova?.state.get());
	const [connection, setConnection] = useState(() => nova?.connectionStatus);
	const [error, setError] = useState("");
	const [ended, setEnded] = useState(false);

	useEffect(() => {
		if (!nova) return;
		const unsubscribe = [
			nova.state.onChange(setState),
			nova.onStart(() => setState(nova.state.get())),
			nova.onEnd(() => setEnded(true)),
			nova.onConnectionChange(setConnection),
			nova.onError(({ message }) => setError(message)),
		];
		try {
			nova.ready();
		} catch (error) {
			// A reloaded frame can receive the start event before React mounts.
			if (error?.code !== "already_started") throw error;
		}
		return () => unsubscribe.forEach((stop) => stop());
	}, []);

	async function dispatch(type, payload) {
		setError("");
		try {
			await nova.dispatch({ type, payload });
		} catch ({ message }) {
			setError(message);
		}
	}

	if (ended) return <p>Spyfall has ended.</p>;
	const isLeader = Boolean(nova?.player && nova.player.id === nova.leaderId);
	return (
		<>
			{!nova && (
				<p>
					Open this game in <a href="https://rocketcrab.com/transfer/tk-spyfall">Rocketcrab</a> to
					play.
				</p>
			)}
			{["reconnecting", "suspended"].includes(connection) && <p role="status">Reconnecting…</p>}
			{error && <p role="alert">{error}</p>}
			{state?.status === "ingame" && state.me?.role ? (
				<InGame
					key={state.currentRoundNum}
					gameState={state}
					dispatch={dispatch}
					isLeader={isLeader}
				/>
			) : (
				<Lobby
					gameState={state}
					dispatch={dispatch}
					isLeader={isLeader}
					minPlayers={game.minPlayers}
				/>
			)}
		</>
	);
}

createRoot(document.getElementById("root")).render(
	<App>
		<Spyfall />
	</App>,
);
