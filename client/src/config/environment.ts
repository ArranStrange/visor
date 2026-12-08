/// <reference types="vite/client" />

// The live API. Production builds use it unless VITE_GRAPHQL_URI says
// otherwise, so a build made without an env file still talks to the real
// backend instead of localhost.
const PRODUCTION_GRAPHQL_URI = "https://visor-backend.onrender.com/graphql";

const getGraphQLEndpoint = () => {
  const isProduction = import.meta.env.PROD;
  const isDevelopment = import.meta.env.DEV;

  if (isProduction) {
    return import.meta.env.VITE_GRAPHQL_URI || PRODUCTION_GRAPHQL_URI;
  }

  if (isDevelopment && typeof window !== "undefined") {
    const hostname = window.location.hostname;
    const isMobile = hostname !== "localhost" && hostname !== "127.0.0.1";

    if (isMobile && import.meta.env.VITE_GRAPHQL_MOBILE_URI) {
      return import.meta.env.VITE_GRAPHQL_MOBILE_URI;
    }

    if (!isMobile && import.meta.env.VITE_GRAPHQL_URI) {
      return import.meta.env.VITE_GRAPHQL_URI;
    }

    if (isMobile) {
      return `http://${hostname}:4000/graphql`;
    }
  }

  if (import.meta.env.VITE_GRAPHQL_URI) {
    return import.meta.env.VITE_GRAPHQL_URI;
  }

  return "http://localhost:4000/graphql";
};

export const ENV_CONFIG = {
  // API Configuration
  GRAPHQL_ENDPOINT: getGraphQLEndpoint(),

  // App Configuration
  APP_NAME: "VISOR",
  APP_VERSION: "1.0.0",

  // Feature Flags
  ENABLE_EMAIL_VERIFICATION:
    import.meta.env.VITE_ENABLE_EMAIL_VERIFICATION !== "false",

  // Narrow film sim listings to the sensor generation of the user's primary
  // camera. On by default; set VITE_ENABLE_CAMERA_FILTER=false to serve
  // unfiltered listings again without a code change.
  ENABLE_CAMERA_FILTER: import.meta.env.VITE_ENABLE_CAMERA_FILTER !== "false",

  // Cloudinary Configuration
  CLOUDINARY_CLOUD_NAME: import.meta.env.VITE_CLOUDINARY_CLOUD_NAME,

  // Development Settings
  IS_DEVELOPMENT: import.meta.env.DEV,
  IS_PRODUCTION: import.meta.env.PROD,
};
