import React from 'react';
import { useForm } from 'react-hook-form';
import { SFTP_FILES_LIST } from '@/types/sftp';
import { convertToPermissions } from '@/lib/utils';

export interface PermissionFormData {

  owner: {
    read: boolean;
    write: boolean;
    execute: boolean;
  };
  groups: {
    read: boolean;
    write: boolean;
    execute: boolean;
  };
  others: {
    read: boolean;
    write: boolean;
    execute: boolean;
  };

}

export function FilePermissions({ data }: { data: SFTP_FILES_LIST }) {
  const perm = convertToPermissions(data.rights)
  const { register } = useForm<PermissionFormData & {
    user: string | number,
    group: string | number
  }>({
    defaultValues: {
      ...perm,
      user: data.owner,
      group: data.group
    }
  });
 
  

  return (
    <div className="p-2 animate-in fade-in duration-200 space-y-5">
      <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
        <div>
          <h2 className="text-base font-semibold text-zinc-100">
            {data.type === "d" ? "Folder" : "File"} Permissions
          </h2>
          <p className="text-[11px] font-mono text-zinc-500 mt-0.5 truncate">{data.name}</p>
        </div>
        <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-white/[0.05] border border-white/[0.08] text-emerald-300">
          {data.rights?.user}{data.rights?.group}{data.rights?.other}
        </span>
      </div>

      <div className="space-y-4">
        <div className="rounded-xl bg-[#0f1014] border border-white/[0.07] p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mb-3">File Access Matrix</div>
          <table className="w-full">
            <thead>
              <tr className="text-left text-[11px] text-zinc-500 uppercase tracking-wider">
                <th className="pb-2 w-1/3">Scope</th>
                <th className="pb-2 text-center">Read</th>
                <th className="pb-2 text-center">Write</th>
                <th className="pb-2 text-center">Execute</th>
              </tr>
            </thead>
            <tbody className="text-xs text-zinc-300 divide-y divide-white/[0.05]">
              <tr>
                <td className="py-2.5 font-medium">Owner</td>
                <td className="text-center"><input type="checkbox" {...register('owner.read')} className="h-3.5 w-3.5 rounded bg-[#16181f] border-white/20 accent-emerald-500" /></td>
                <td className="text-center"><input type="checkbox" {...register('owner.write')} className="h-3.5 w-3.5 rounded bg-[#16181f] border-white/20 accent-emerald-500" /></td>
                <td className="text-center"><input type="checkbox" {...register('owner.execute')} className="h-3.5 w-3.5 rounded bg-[#16181f] border-white/20 accent-emerald-500" /></td>
              </tr>
              <tr>
                <td className="py-2.5 font-medium">Groups</td>
                <td className="text-center"><input type="checkbox" {...register('groups.read')} className="h-3.5 w-3.5 rounded bg-[#16181f] border-white/20 accent-emerald-500" /></td>
                <td className="text-center"><input type="checkbox" {...register('groups.write')} className="h-3.5 w-3.5 rounded bg-[#16181f] border-white/20 accent-emerald-500" /></td>
                <td className="text-center"><input type="checkbox" {...register('groups.execute')} className="h-3.5 w-3.5 rounded bg-[#16181f] border-white/20 accent-emerald-500" /></td>
              </tr>
              <tr>
                <td className="py-2.5 font-medium">Others</td>
                <td className="text-center"><input type="checkbox" {...register('others.read')} className="h-3.5 w-3.5 rounded bg-[#16181f] border-white/20 accent-emerald-500" /></td>
                <td className="text-center"><input type="checkbox" {...register('others.write')} className="h-3.5 w-3.5 rounded bg-[#16181f] border-white/20 accent-emerald-500" /></td>
                <td className="text-center"><input type="checkbox" {...register('others.execute')} className="h-3.5 w-3.5 rounded bg-[#16181f] border-white/20 accent-emerald-500" /></td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="rounded-xl bg-[#0f1014] border border-white/[0.07] p-4 space-y-3">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">Ownership</div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] text-zinc-500 mb-1">User / UID</label>
              <input
                type="text"
                {...register('user')}
                className="w-full bg-[#090a0d] border border-white/[0.08] rounded-lg px-3 py-2 text-xs font-mono text-zinc-200 outline-none focus:border-emerald-500/50"
              />
            </div>
            <div>
              <label className="block text-[11px] text-zinc-500 mb-1">Group / GID</label>
              <input
                type="text"
                {...register('group')}
                className="w-full bg-[#090a0d] border border-white/[0.08] rounded-lg px-3 py-2 text-xs font-mono text-zinc-200 outline-none focus:border-emerald-500/50"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}