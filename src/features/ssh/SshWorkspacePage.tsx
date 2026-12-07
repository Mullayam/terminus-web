
import TerminalTab from './TerminalTab';
import { useSSHStore } from '@/store/sshStore';
import { v4 as uuid } from 'uuid'

import StoredHosts from '@/features/hosts/StoredHostsGrid';
import SessionActivityMonitor from './components/SessionActivityMonitor';
import { useCustomEvent } from '@/hooks/use-events';
import { HostsObject } from '@/types/host';
import { useEffect, useLayoutEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { idb } from '@/lib/idb';
import { useStore } from '@/store';

export default function NewSSH() {
    const location = useLocation()
    const { tabs, activeTabId, addSession, addTab, clearActiveTab } = useSSHStore()
    const [hosts, setHosts] = useState<HostsObject[]>([])
    const { listen: listenNewConnectionClick } = useCustomEvent("NEW_SSH_CLIENT")
    const store = useStore()

    const openHostSession = (data: HostsObject) => {
        const id = uuid()
        const existingTitles = useSSHStore.getState().tabs.map(tab => tab.title)
        let uniqueTitle = data.host
        if (existingTitles.includes(data.host)) {
            let maxNumber = 0
            const regex = new RegExp(`^${data.host.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\((\\d+)\\)$`)
            existingTitles.forEach(title => {
                if (title === data.host) maxNumber = Math.max(maxNumber, 0)
                else {
                    const match = title.match(regex)
                    if (match) maxNumber = Math.max(maxNumber, parseInt(match[1]))
                }
            })
            uniqueTitle = `${data.host}(${maxNumber + 1})`
        }

        addSession({
            sessionId: id,
            host: data.host,
            username: data.username,
            status: 'connecting',
            sftp_enabled: false
        })

        addTab({
            id,
            title: uniqueTitle,
            sessionId: id
        })

        store.setActiveTabData(data)
    }

    // Landing on /ssh/connect always shows the saved-hosts grid, unless
    // explicitly navigated with keepActiveTab or openHost state.
    useLayoutEffect(() => {
        const state = location.state as { keepActiveTab?: boolean; openHost?: HostsObject } | null
        if (state?.openHost) {
            openHostSession(state.openHost)
            return
        }
        if (state?.keepActiveTab) {
            return
        }
        clearActiveTab()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    const refreshHosts = () => {
        idb.getAllItems("hosts").then((data) => {
            if (data) setHosts(data as any)
        })
    }

    const handleClickOnHostCard = async (index: any) => {
        let data = hosts[index]
        if (!data) {
            idb.getAllItems("hosts").then((data) => {
                if (data) {
                    setHosts(data as any)
                }
            })
        }


        const id = uuid()

        const generateUniqueTitle = (baseHost: string) => {
            const existingTitles = tabs.map(tab => tab.title)

            if (!existingTitles.includes(baseHost)) {
                return baseHost
            }

            let maxNumber = 0
            const regex = new RegExp(`^${baseHost.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\((\\d+)\\)$`)

            existingTitles.forEach(title => {
                if (title === baseHost) {
                    maxNumber = Math.max(maxNumber, 0)
                } else {
                    const match = title.match(regex)
                    if (match) {
                        maxNumber = Math.max(maxNumber, parseInt(match[1]))
                    }
                }
            })

            return `${baseHost}(${maxNumber + 1})`
        }

        const uniqueTitle = generateUniqueTitle(data.host)
        addSession({
            sessionId: id,
            host: data.host,
            username: data.username,
            status: 'connecting',
            sftp_enabled: false
        })

        addTab({
            id,
            title: uniqueTitle,
            sessionId: id
        })

        store.setActiveTabData(data);
    }

    useEffect(() => {

        idb.getAllItems("hosts").then((data) => {
            if (data) {
                setHosts(data as any)
            }
        })

        const unsubscribe = listenNewConnectionClick(handleClickOnHostCard)
        return () => unsubscribe()
    }, [hosts, activeTabId])

    // Trigger xterm fit cleanly when switching between kept-alive SSH tabs
    useEffect(() => {
        if (!activeTabId) return;
        const raf = requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
        return () => cancelAnimationFrame(raf);
    }, [activeTabId]);

    return (
        <div className='w-full h-full overflow-hidden'>
            <SessionActivityMonitor />
            {!activeTabId && <StoredHosts hosts={hosts} handleClickOnHostCard={handleClickOnHostCard} onHostsChanged={refreshHosts} />}
            {tabs.map((tab) => (
                <div key={tab.id} className={tab.id === activeTabId ? 'w-full h-full' : 'hidden'}>
                    <TerminalTab sessionId={tab.sessionId} />
                </div>
            ))}
        </div>
    );
}
