import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { SplashScreen } from '../shared/ui/SplashScreen';

describe('startup progress', () => {
  it('shows zero until initialization completes rather than claiming simulated work', () => {
    const html = renderToStaticMarkup(createElement(SplashScreen, { progress: 0, message: 'Connecting to local database…' }));
    expect(html).toContain('0%');
    expect(html).toContain('width:0%');
    expect(html).not.toContain('Verifying schema migrations');
  });
});
