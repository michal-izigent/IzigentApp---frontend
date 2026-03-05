import React from "react";

export default function Logo({ dark = false }) {
  return (
    <div className="logo">
      <div className="logo-icon">i</div>
      <span className="logo-wordmark" style={dark ? { color: "white" } : undefined}>
        izigent
      </span>
    </div>
  );
}
