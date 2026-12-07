import React, { Suspense } from "react";
import "./app/App.css";
import "./index.css";
import ReactDOM from "react-dom/client";
import { router } from "./app/router.tsx";
import { RouterProvider } from "react-router-dom";
import { ThemeProvider } from "@/components/common/theme-provider.tsx";
import FullScreenLoader from "@/components/common/FullScreenLoader.tsx";


ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ThemeProvider>
      <Suspense fallback={<FullScreenLoader />}>
        <RouterProvider router={router} />
      </Suspense>
    </ThemeProvider>
  </React.StrictMode>
);
