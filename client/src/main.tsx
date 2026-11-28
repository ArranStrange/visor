import React from "react";
import ReactDOM from "react-dom/client";
import { ApolloProvider } from "@apollo/client";
import App from "./App.tsx";
import apolloClient from "./graphql/apolloClient";
import { setupErrorHandling } from "./utils/errorHandling";
import { captureInstallPrompt } from "./features/pwa/utils/installPrompt";
import "./index.css";

setupErrorHandling();
// Must run before React mounts: beforeinstallprompt fires during load and
// only fires once, so a listener attached from a component can miss it.
captureInstallPrompt();

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ApolloProvider client={apolloClient}>
      <App />
    </ApolloProvider>
  </React.StrictMode>
);
