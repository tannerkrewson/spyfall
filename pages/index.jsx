import React from "react";
import BuyMe from "../components/BuyMe";
import { useI18n } from "../locales";

export default function Home({ navigate }) {
	const t = useI18n();
	return (
		<div className="main-menu spyfall-home">
			<h3 tabIndex={-1}>{t("ui.welcome to spyfall")}</h3>
			<hr />
			<div className="landing-actions">
				<a className="button" href="https://rocketcrab.com/transfer/tk-spyfall">
					Play in Rocketcrab
				</a>
				<a className="button" href="./how-to-play.html" onClick={navigate}>
					How to Play
				</a>
				<div className="landing-support">
					<BuyMe />
				</div>
			</div>
		</div>
	);
}
