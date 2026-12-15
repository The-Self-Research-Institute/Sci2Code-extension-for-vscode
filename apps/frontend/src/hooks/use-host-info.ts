import { useEffect, useState } from 'react';

import { usePlatform } from './use-platform';

import type { HostInfo } from '../platform/platform.interface';

export type HostInfoState =
  | { readonly status: 'loading' }
  | { readonly status: 'ready'; readonly hostInfo: HostInfo }
  | { readonly status: 'error'; readonly error: string };

export function useHostInfo(): HostInfoState {
  const platform = usePlatform();
  const [state, setState] = useState<HostInfoState>({ status: 'loading' });

  useEffect(() => {
    let active = true;
    platform.getHostInfo().then(
      (hostInfo) => {
        if (active) {
          setState({ status: 'ready', hostInfo });
        }
      },
      (error: unknown) => {
        if (active) {
          setState({ status: 'error', error: error instanceof Error ? error.message : 'Unknown' });
        }
      },
    );
    return () => {
      active = false;
    };
  }, [platform]);

  return state;
}
