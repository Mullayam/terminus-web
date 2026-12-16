import { lazy, Suspense } from "react";
import App from "./App";
import RouteErrorBoundary from "@/components/common/RouteErrorBoundary";
import Seo from "@/components/common/Seo";
import { Loader2 } from "lucide-react";



// Keep the workspace lazy: a static import here ships xterm, Dexie, etc. to the landing page.
const ProtectedLayout = lazy(() => import("@/features/dashboard/WorkspaceLayout"));
const SelectService = lazy(() => import("@/features/dashboard/DashboardOverviewPage"));
const NewSSH = lazy(() => import("@/features/ssh/SshWorkspacePage"));
const SFTP = lazy(() => import("@/features/sftp/SftpWorkspacePage"));


const FileEditorMonacoPage = lazy(() => import("@/features/sftp/pages/FileEditorMonacoPage"));
const FileEditorModulePage = lazy(() => import("@/features/sftp/pages/FileEditorModulePage"));
const FileEditorApiPage = lazy(() => import("@/features/sftp/pages/FileEditorApiPage"));
const MediaPreviewPage = lazy(() => import("@/features/sftp/pages/MediaPreviewPage"));

const TerminalComponent = lazy(() => import("@/features/shared-terminal/SharedTerminalPage"));
const CollabTerminalPage = lazy(() => import("@/modules/collab-terminal/page/CollabTerminalPage"));

/** Inline loading spinner shown while a lazy route chunk is being fetched */
function RouteLoader() {
    return (
        <div className="flex items-center justify-center h-screen w-full bg-[#09090b]">
            <div className="flex flex-col items-center gap-3">
                <Loader2 className="w-7 h-7 animate-spin text-emerald-400" />
                <span className="text-xs font-mono text-zinc-500">Loading workspace…</span>
            </div>
        </div>
    );
}

/** Wrap a lazy element in Suspense with the route loader */
function withSuspense(element: React.ReactNode) {
    return <Suspense fallback={<RouteLoader />}>{element}</Suspense>;
}


import { createBrowserRouter } from "react-router-dom";
import SocketContextProvider from "@/context/socket-context";
export const router = createBrowserRouter([
    {
        path: "/",
        index: true,
        element: (
            <>
                <Seo path="/" />
                <App />
            </>
        ),
        errorElement: <RouteErrorBoundary />,

    },
    {
        path: "about",
        element: (
            <>
                <Seo title="About — Terminus Web" noindex />
                <div>About</div>
            </>
        ),
    },

    {
        path: "/ssh/terminal/:sessionid",
        errorElement: <RouteErrorBoundary />,
        element: (
            <SocketContextProvider>
                <Seo noindex />
                {withSuspense(<TerminalComponent />)}
            </SocketContextProvider>
        ),
    },
    {
        path: "/ssh",
        element: (
            <>
                <Seo noindex />
                {withSuspense(<ProtectedLayout />)}
            </>
        ),
        errorElement: <RouteErrorBoundary />,
        children: [
            {
                index: true,
                path: "",
                element: withSuspense(<SelectService />),
            },

            {
                path: "connect",
                element: withSuspense(<NewSSH />),
            },

            {
                path: "sftp",
                element: withSuspense(<SFTP />),
            },
            {
                path: "sftp/editor",
                element: withSuspense(<FileEditorMonacoPage />),
            },
            {
                path: "sftp/api-editor",
                element: withSuspense(<FileEditorApiPage />),
            },
            {
                path: "sftp/module-editor",
                element: withSuspense(<FileEditorModulePage />),
            },
            {
                path: "sftp/preview",
                element: withSuspense(<MediaPreviewPage />),
            },


        ]
    },
    {
        path: "/collab/terminal/:sessionId",
        errorElement: <RouteErrorBoundary />,
        element: (
            <>
                <Seo title="Collaborative Terminal — Terminus Web" noindex />
                {withSuspense(<CollabTerminalPage />)}
            </>
        ),
    },
    {
        path: "*",
        element: (
            <>
                <Seo title="Page not found — Terminus Web" noindex />
                <div>404</div>
            </>
        ),
    },
]);
