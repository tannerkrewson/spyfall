import React from "react";
import BuyMe from "../components/BuyMe";
import { useI18n } from "../locales";

export default function Home() {
	const t = useI18n();
	return (
		<div className="main-menu">
			<h3>{t("ui.welcome to spyfall")}</h3>
			<hr />
			<div className="button-container landing-actions">
				<a className="button btn-large" href="https://rocketcrab.com/transfer/tk-spyfall">
					Play in Rocketcrab
				</a>
				<a className="button" href="./how-to-play.html">
					How to Play
				</a>
			</div>
			<BuyMe />
		</div>
	);
}
