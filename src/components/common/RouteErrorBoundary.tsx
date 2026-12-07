import { useRouteError, isRouteErrorResponse, useNavigate } from "react-router-dom";
import { AlertTriangle, RefreshCw, Home } from "lucide-react";

/**
 * Route-level error boundary used as `errorElement` in react-router.
 * Shows a friendly UI instead of the default "Unexpected Application Error!" page.
 */
export default function RouteErrorBoundary() {
  const error = useRouteError();
  const navigate = useNavigate();

  let title = "Something went wrong";
  let message = "An unexpected error occurred while loading this page.";

  if (isRouteErrorResponse(error)) {
    title = `${error.status} — ${error.statusText}`;
    message = error.data?.message ?? "The page you're looking for could not be loaded.";
  } else if (error instanceof Error) {
    if (error.message.includes("dynamically imported module") || error.message.includes("Failed to fetch")) {
      title = "Failed to load page";
      message = "The page module could not be loaded. This usually means the server restarted or your network dropped. Try refreshing.";
    } else {
      message = error.message;
    }
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-[#09090b] text-zinc-200 p-6">
      <div className="max-w-md w-full rounded-2xl border border-white/[0.08] bg-[#0f1014] p-8 text-center space-y-6 shadow-2xl">
        <div className="flex justify-center">
          <div className="w-14 h-14 rounded-xl border border-rose-500/25 bg-rose-500/10 flex items-center justify-center">
            <AlertTriangle className="w-7 h-7 text-rose-400" />
          </div>
        </div>

        <div className="space-y-2">
          <h1 className="text-lg font-semibold text-zinc-100">{title}</h1>
          <p className="text-sm text-zinc-400 leading-relaxed">{message}</p>
        </div>

        <div className="flex items-center justify-center gap-3 pt-1">
          <button
            onClick={() => window.location.reload()}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-emerald-500 hover:bg-emerald-400 text-zinc-950 transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            Reload Page
          </button>
          <button
            onClick={() => navigate("/")}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-white/[0.08] bg-white/[0.04] hover:bg-white/[0.08] text-zinc-200 transition-colors"
          >
            <Home className="w-4 h-4" />
            Go Home
          </button>
        </div>
      </div>
    </div>
  );
}
