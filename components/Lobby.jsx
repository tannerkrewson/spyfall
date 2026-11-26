import React from "react";
import { useI18n } from "../locales";

import Settings from "./Settings";
import ThanksForPlaying from "./ThanksForPlaying";
import HideableContainer from "./HideableContainer";

const Lobby = ({ gameState, dispatch, isLeader, minPlayers }) => {
	const t = useI18n();
	const ready = gameState?.players.filter(({ connected }) => connected).length >= minPlayers;
	return (
		<>
			<h4>{t("ui.welcome to spyfall")}</h4>
			<hr />
			{gameState ? (
				<>
					<ol className="lobby-player-list">
						{gameState.players.map(({ id, name }) => (
							<li key={id} className="player-box">
								{name}
							</li>
						))}
					</ol>
					{isLeader && (
						<>
							<HideableContainer title="Game Settings" initialHidden={true}>
								<Settings gameState={gameState} dispatch={dispatch} />
							</HideableContainer>
							<div className="button-container">
								<button
									className="btn-start"
									onClick={() => dispatch("startGame")}
									disabled={!ready}
								>
									{t("ui.start game")}
								</button>
							</div>
						</>
					)}
					{!ready && <p>Waiting for at least {minPlayers} players.</p>}
					{ready && !isLeader && <p>Waiting for the party leader to start the round.</p>}
					{gameState.currentRoundNum > 1 && <ThanksForPlaying />}
				</>
			) : (
				<p>{t("ui.waiting for players")}</p>
			)}
		</>
	);
};

export default Lobby;
