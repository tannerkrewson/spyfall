import React, { useId, useState } from "react";
import { useI18n } from "../locales";

const HideableContainer = ({ children, initialHidden, title }) => {
	const [showContent, setShowContent] = useState(!initialHidden);
	const contentId = useId();
	const t = useI18n();
	const toggle = () => setShowContent((visible) => !visible);

	return (
		<div className="status-container" data-expanded={showContent}>
			<div className="status-container-header">
				<button
					type="button"
					className="btn-toggle-status btn-toggle-status-left"
					onClick={toggle}
					aria-expanded={showContent}
					aria-controls={contentId}
				>
					{title}
				</button>
				<button
					type="button"
					className="btn-toggle-status btn-toggle-status-right"
					onClick={toggle}
					aria-expanded={showContent}
					aria-controls={contentId}
				>
					{t(showContent ? "ui.hide" : "ui.show")}
				</button>
			</div>
			<div id={contentId} hidden={!showContent}>
				{showContent && children}
			</div>
		</div>
	);
};

export default HideableContainer;
