import { createContext } from 'react';

import type { PlatformAdapter } from '../platform/platform.interface';

export const PlatformContext = createContext<PlatformAdapter | null>(null);
