import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Uygulama } from "./Uygulama";
import "@fontsource/bungee/latin-400.css";
import "@fontsource/bungee/latin-ext-400.css";
import "@fontsource/rubik/latin-400.css";
import "@fontsource/rubik/latin-ext-400.css";
import "@fontsource/rubik/latin-500.css";
import "@fontsource/rubik/latin-ext-500.css";
import "@fontsource/rubik/latin-700.css";
import "@fontsource/rubik/latin-ext-700.css";
import "./stil.css";

createRoot(document.getElementById("kok")!).render(
  <StrictMode>
    <Uygulama />
  </StrictMode>,
);
