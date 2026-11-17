import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // habilitamos el sistema de ruteo spa
    provideRouter(routes),
    // habilitamos httpclient para poder hacer peticiones al backend en nestjs
    provideHttpClient(),
  ],
};
