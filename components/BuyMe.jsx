import React from "react";
import coffeeButton from "../assets/buy-me-a-coffee.png";

export default function BuyMe() {
	return (
		<a
			className="bmc-button"
			href="https://www.buymeacoffee.com/tannerkrewson"
			target="_blank"
			rel="noopener noreferrer"
		>
			<img src={coffeeButton} alt="Buy me a coffee" />
		</a>
	);
}
