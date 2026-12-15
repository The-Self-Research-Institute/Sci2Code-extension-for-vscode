import { useHostInfo } from '../hooks/use-host-info';
import { usePlatform } from '../hooks/use-platform';

/** Bootstrap diagnostics only: shows which host adapter is active. Not a product screen. */
export function HomeRoute() {
  const platform = usePlatform();
  const hostInfo = useHostInfo();

  return (
    <section aria-labelledby="runtime-heading">
      <h2 id="runtime-heading">Runtime</h2>
      <dl className="runtime">
        <dt>Platform</dt>
        <dd data-testid="platform-kind">{platform.kind}</dd>
        <dt>Host</dt>
        <dd data-testid="host-status">
          {hostInfo.status === 'loading' && 'Connecting…'}
          {hostInfo.status === 'error' && `Unavailable (${hostInfo.error})`}
          {hostInfo.status === 'ready' &&
            `${hostInfo.hostInfo.host}${hostInfo.hostInfo.hostVersion ? ` ${hostInfo.hostInfo.hostVersion}` : ''}`}
        </dd>
      </dl>
    </section>
  );
}
