import React from "react";

export default function Home({ navigate }) {
	return (
		<section className="landing">
			<h1 tabIndex={-1}>Spyfall</h1>
			<p>
				Everyone knows the location except the spy. Ask questions, trade suspicions, and see who
				gives themselves away.
			</p>
			<div className="landing-actions">
				<a className="landing-play" href="https://rocketcrab.com/transfer/tk-spyfall">
					Play in Rocketcrab
				</a>
				<a className="landing-rules" href="./how-to-play.html" onClick={navigate}>
					How to Play
				</a>
			</div>
			<a className="landing-support" href="https://www.buymeacoffee.com/tannerkrewson">
				Buy me a taco
			</a>
		</section>
	);
}
