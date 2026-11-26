import React, { useId } from "react";

const Settings = ({ gameState, dispatch }) => {
	const { settings, AVAILABLE_LOCATION_PACKS } = gameState;
	const {
		timeLimit: serverMinutes,
		locationPack: serverPackId,
		includeAllSpy: serverIncludeAllSpy,
	} = settings;

	return (
		<div
			style={{
				paddingTop: "1em",
			}}
		>
			<TimeLimit
				onSetMinutes={(minutes) => dispatch("setTimeLimit", minutes)}
				serverMinutes={serverMinutes}
			/>
			<br />
			<LocationPack
				onSetLocationPack={(packId) => dispatch("setLocationPack", packId)}
				serverPackId={serverPackId}
				locationPackList={AVAILABLE_LOCATION_PACKS}
			/>
			<IncludeAllSpy
				onSetIncludeAllSpy={(includeAllSpy) => dispatch("setIncludeAllSpy", includeAllSpy)}
				serverIncludeAllSpy={serverIncludeAllSpy}
			/>
		</div>
	);
};

const TimeLimit = ({ onSetMinutes, serverMinutes }) => {
	const minLength = 0;
	const maxLength = 60;

	const minutes = serverMinutes;
	const handleChange = (change) => () => onSetMinutes(minutes + change);

	return (
		<div>
			<label>Time Limit:</label>
			<div style={{ margin: "-.5em 0 -1em" }}>
				<button className="btn-small" onClick={handleChange(-1)} disabled={minutes <= minLength}>
					-
				</button>
				<span>
					{minutes} minute{minutes !== 1 ? "s" : ""}
				</span>

				<button className="btn-small" onClick={handleChange(1)} disabled={minutes >= maxLength}>
					+
				</button>
			</div>
		</div>
	);
};

const LocationPack = ({ onSetLocationPack, locationPackList, serverPackId }) => {
	const id = useId();

	return (
		<div>
			<label htmlFor={id}>Location Pack:</label>
			<select
				className="u-full-width"
				id={id}
				value={serverPackId}
				onChange={({ target: { value } }) => onSetLocationPack(value)}
				style={{ maxWidth: "10em" }}
			>
				{locationPackList.map(({ id, name }) => (
					<option key={id} value={id}>
						{name}
					</option>
				))}
			</select>
		</div>
	);
};

const IncludeAllSpy = ({ onSetIncludeAllSpy, serverIncludeAllSpy }) => {
	return (
		<label>
			<input
				type="checkbox"
				onChange={({ target: { checked } }) => onSetIncludeAllSpy(checked)}
				checked={serverIncludeAllSpy}
			/>
			<span className="label-body">Enable ~2% chance all players are spies</span>
		</label>
	);
};

export default Settings;
