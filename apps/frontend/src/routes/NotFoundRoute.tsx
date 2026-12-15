import { Link } from 'react-router';

export function NotFoundRoute() {
  return (
    <section>
      <h2>Page not found</h2>
      <Link to="/">Back to start</Link>
    </section>
  );
}
