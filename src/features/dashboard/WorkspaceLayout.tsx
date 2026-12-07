import { Outlet, useLocation } from 'react-router-dom';
import { SaasWorkspaceShell } from '@/components/common/SaasWorkspaceShell';

const FULLSCREEN_PREFIXES = [
  '/ssh/sftp/editor',
  '/ssh/sftp/api-editor',
  '/ssh/sftp/module-editor',
  '/ssh/sftp/preview',
];

const WorkspaceLayout = () => {
  const { pathname } = useLocation();
  const isFullScreenTool = FULLSCREEN_PREFIXES.some((prefix) =>
    pathname.startsWith(prefix),
  );

  if (isFullScreenTool) {
    return (
      <div className="flex flex-col overflow-hidden bg-[#09090b] text-zinc-100 h-screen">
        <Outlet />
      </div>
    );
  }

  return (
    <SaasWorkspaceShell>
      <Outlet />
    </SaasWorkspaceShell>
  );
};

export default WorkspaceLayout;
