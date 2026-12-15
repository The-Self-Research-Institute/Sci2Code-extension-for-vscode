import { AppLayout } from '../layouts/AppLayout';

import { HomeRoute } from './HomeRoute';
import { NotFoundRoute } from './NotFoundRoute';

import type { RouteObject } from 'react-router';

export const routes: RouteObject[] = [
  {
    path: '/',
    element: <AppLayout />,
    children: [
      { index: true, element: <HomeRoute /> },
      { path: '*', element: <NotFoundRoute /> },
    ],
  },
];
