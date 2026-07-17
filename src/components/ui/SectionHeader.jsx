import React from "react";

export default function SectionHeader({ title, description, actions }) {
  return (
    <div className="section-header">
      <div>
        <p className="section-eyebrow">{title}</p>
        <h2>{description}</h2>
      </div>
      {actions ? <div className="section-actions">{actions}</div> : null}
    </div>
  );
}
