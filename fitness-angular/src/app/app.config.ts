import { ApplicationConfig } from '@angular/platform-browser';
import { provideRouter, withInMemoryScrolling, withRouterConfig } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(
      routes,
      withInMemoryScrolling({ scrollPositionRestoration: 'enabled', anchorScrolling: 'enabled' }),
      // Lets a link to a section scroll there again after the visitor has moved on.
      withRouterConfig({ onSameUrlNavigation: 'reload' })
    ),
    provideHttpClient(),
  ],
};
