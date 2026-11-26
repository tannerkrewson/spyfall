import React from "react";
import Swal from "sweetalert2";

import StrikeableBox from "./StrikeableBox";
import HideableContainer from "./HideableContainer";
import { useI18n } from "../locales";

const InGame = ({ gameState, dispatch, isLeader }) => {
	const { me, location, locationList, players, timeLeft, timePaused, settings } = gameState;

	const t = useI18n();

	const isSpy = me.role === "spy";
	const firstPlayer = players.find((player) => player.isFirst);

	const timeExpired = timeLeft <= 0;
	const minutesLeft = Math.floor(timeLeft / 60);
	const secondsLeft = ((timeLeft % 60) + "").padStart(2, "0");
	const showTapToPause = !timePaused && timeLeft > 0;

	const handleTogglePause = () => {
		if (timeExpired) return;

		dispatch("togglePause");
	};

	return (
		<div name="gameView" style={{ userSelect: "none" }}>
			{settings.timeLimit !== 0 && (
				<div style={{ marginBottom: "1em" }} onClick={handleTogglePause}>
					<h4
						className={
							"game-countdown " + (timeExpired ? "finished " : " ") + (timePaused ? "paused" : "")
						}
						style={{ marginBottom: "0.25em" }}
					>
						{minutesLeft}:{secondsLeft}
					</h4>
					<div>
						{timePaused && <div className="red-text">Game paused</div>}
						{showTapToPause && <div className="subtitle">Tap to pause</div>}
					</div>
				</div>
			)}

			<HideableContainer title={"Your Role"} initialHidden={false}>
				<div className="status-container-content">
					{isSpy && (
						<div className="player-status player-status-spy">{t("ui.you are the spy")}</div>
					)}
					{!isSpy && (
						<>
							<div
								className="player-status player-status-not-spy"
								dangerouslySetInnerHTML={{
									__html: t("ui.you are not the spy"),
								}}
							></div>

							<div className="current-location">
								<div className="current-location-header">{t("ui.the location")}: </div>
								<div className="current-location-name">{t(location.name)}</div>
							</div>

							<div className="current-role">
								<div className="current-role-header">{t("ui.your role")}: </div>
								<div className="current-role-name">{t(me.role)}</div>
							</div>
						</>
					)}
				</div>
			</HideableContainer>

			{me.isFirst && <div className="red-text">You will ask the first question.</div>}
			{!me.isFirst && firstPlayer && (
				<div>The first question will be asked by {firstPlayer.name}.</div>
			)}

			<h5>{t("ui.players")}</h5>
			<ul className="ingame-player-list">
				{players.map((player) => (
					<StrikeableBox key={player.id}>
						{player.name}
						{!player.name && <i>Joining...</i>}
						{player.isFirst && (
							<div
								className="first-player-indicator"
								dangerouslySetInnerHTML={{ __html: t("ui.first") }}
							></div>
						)}
						{!player.connected && <i> (Disconnected)</i>}
					</StrikeableBox>
				))}
			</ul>

			<div className="u-cf"></div>

			<h5>{t("ui.location reference")}</h5>
			<ul className="location-list">
				{locationList.map((name, i) => (
					<StrikeableBox key={i}>{t(name)}</StrikeableBox>
				))}
			</ul>

			{isLeader && (
				<div className="button-container">
					<button
						className="btn-end"
						onClick={() => popup(t("ui.end game"), t("ui.back"), () => dispatch("endGame"))}
					>
						{t("ui.end game")}
					</button>
				</div>
			)}
		</div>
	);
};

const popup = (yesText, noText, onYes) =>
	Swal.fire({
		title: "Are you sure?",
		icon: "warning",
		showCancelButton: true,
		confirmButtonText: yesText,
		cancelButtonText: noText,
	}).then((result) => {
		if (result.value) {
			onYes();
		}
	});

export default InGame;
