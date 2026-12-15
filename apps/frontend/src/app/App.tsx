import { useMemo } from 'react';
import { RouterProvider } from 'react-router';

import { PlatformContext } from './platform-context';
import { createAppRouter } from './router';

import type { PlatformAdapter } from '../platform/platform.interface';

export interface AppProps {
  readonly platform: PlatformAdapter;
}

export function App({ platform }: AppProps) {
  const router = useMemo(() => createAppRouter(platform.routing), [platform.routing]);
  return (
    <PlatformContext value={platform}>
      <RouterProvider router={router} />
    </PlatformContext>
  );
}
