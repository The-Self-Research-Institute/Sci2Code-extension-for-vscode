import { use } from 'react';

import { PlatformContext } from '../app/platform-context';

import type { PlatformAdapter } from '../platform/platform.interface';

export function usePlatform(): PlatformAdapter {
  const platform = use(PlatformContext);
  if (!platform) {
    throw new Error('usePlatform() must be used inside <App>');
  }
  return platform;
}
