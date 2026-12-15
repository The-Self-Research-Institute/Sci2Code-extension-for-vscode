import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { App } from '../../src/app/App';
import { createFakePlatform } from '../fixtures/fake-platform';

describe('<App>', () => {
  it('renders the application shell with the active platform', async () => {
    render(<App platform={createFakePlatform({ kind: 'desktop' })} />);

    expect(screen.getByRole('heading', { name: 'Sci2Code' })).toBeInTheDocument();
    expect(screen.getByTestId('platform-kind')).toHaveTextContent('desktop');
    expect(await screen.findByText('desktop 1.0.0-test')).toBeInTheDocument();
  });

  it('reports host connection failures instead of crashing', async () => {
    const platform = createFakePlatform({
      getHostInfo: () => Promise.reject(new Error('no host')),
    });
    render(<App platform={platform} />);

    expect(await screen.findByText('Unavailable (no host)')).toBeInTheDocument();
  });
});
