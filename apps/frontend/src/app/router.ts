import { createBrowserRouter, createHashRouter } from 'react-router';

import { routes } from '../routes/routes';

import type { RoutingMode } from '../platform/platform.interface';

export function createAppRouter(routing: RoutingMode) {
  return routing === 'hash' ? createHashRouter(routes) : createBrowserRouter(routes);
}
