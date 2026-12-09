import React from "react";
import logo from "../assets/logo2.png";

export default function Header({ title }) {
  return (
    <div className="header">
      <img
        src={logo}
        alt="SRM Dental Logo"
        className="logo"
      />

      {title && <h2 className="title">{title}</h2>}
    </div>
  );
}