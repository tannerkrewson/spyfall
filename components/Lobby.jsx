import React from "react";
import { useI18n } from "../locales";

import Settings from "./Settings";
import ThanksForPlaying from "./ThanksForPlaying";
import HideableContainer from "./HideableContainer";

const Lobby = ({ gameState, partyPlayers, dispatch, isLeader, minPlayers }) => {
	const t = useI18n();
	const roster = gameState?.players.length ? gameState.players : partyPlayers;
	const inLobby = gameState?.status === "lobby";
	const playerCount = gameState?.players.filter(({ connected }) => connected).length ?? 0;
	const ready = inLobby && playerCount >= minPlayers;

	return (
		<>
			<h4>{t("ui.welcome to spyfall")}</h4>
			<hr />
			{roster.length > 0 && (
				<ol className="lobby-player-list">
					{roster.map(({ id, name }) => (
						<li key={id} className="player-box">
							{name}
						</li>
					))}
				</ol>
			)}
			{isLeader && (!gameState || inLobby) && (
				<>
					{inLobby && (
						<HideableContainer title="Game Settings" initialHidden={true}>
							<Settings gameState={gameState} dispatch={dispatch} />
						</HideableContainer>
					)}
					<div className="button-container">
						<button className="btn-start" onClick={() => dispatch("startGame")} disabled={!ready}>
							{t("ui.start game")}
						</button>
					</div>
				</>
			)}
			{!inLobby && (
				<p role="status">{gameState ? "Loading your role…" : "Connecting to the Spyfall game…"}</p>
			)}
			{inLobby && playerCount < minPlayers && <p>Waiting for at least {minPlayers} players.</p>}
			{ready && !isLeader && <p>Waiting for the party leader to start the round.</p>}
			{gameState?.currentRoundNum > 1 && <ThanksForPlaying />}
		</>
	);
};

export default Lobby;
