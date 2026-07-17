import React, { useEffect, useState } from "react";
import DashboardPage from "./pages/DashboardPage.jsx";
import AdminPage from "./pages/AdminPage.jsx";

export default function App() {
  const [theme, setTheme] = useState(() => {
    const savedTheme = window.localStorage.getItem("qrupi-theme");
    if (savedTheme === "dark" || savedTheme === "light") return savedTheme;
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    window.localStorage.setItem("qrupi-theme", theme);
    window.dispatchEvent(new CustomEvent("qrupi-theme-change", { detail: theme }));
  }, [theme]);

  return (
    <>
      {window.location.pathname.startsWith("/admin") ? <AdminPage /> : <DashboardPage />}
      <button
        className="theme-toggle"
        type="button"
        onClick={() => setTheme((current) => (current === "dark" ? "light" : "dark"))}
        aria-label={`Aktifkan mode ${theme === "dark" ? "terang" : "gelap"}`}
        title={`Aktifkan mode ${theme === "dark" ? "terang" : "gelap"}`}
      >
        <span aria-hidden="true">{theme === "dark" ? "☀" : "☾"}</span>
        <span>{theme === "dark" ? "Mode terang" : "Mode gelap"}</span>
      </button>
    </>
  );
}
