import React from "react";
import logo from "../assets/logo2.png";

export default function Logo({ height = 40 }) {
  return (
    <img
      src={logo}
      alt="Logo"
      style={{ height }}
    />
  );
}
