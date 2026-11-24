import { Routes } from '@angular/router';
import { CargandoComponent } from './pages/cargando/cargando';
import { LoginComponent } from './pages/login/login';
import { RegistroComponent } from './pages/registro/registro';
import { PublicacionesComponent } from './pages/publicaciones/publicaciones';
import { PublicacionDetalleComponent } from './pages/publicacion-detalle/publicacion-detalle';
import { MiPerfilComponent } from './pages/mi-perfil/mi-perfil';
import { authGuard } from './guards/auth.guard';
import { adminGuard } from './guards/admin.guard';

export const routes: Routes = [
  { path: '', component: CargandoComponent, pathMatch: 'full' },
  { path: 'cargando', component: CargandoComponent },
  { path: 'login', component: LoginComponent },
  { path: 'registro', component: RegistroComponent },
  {
    path: 'publicaciones',
    component: PublicacionesComponent,
    canActivate: [authGuard],
  },
  {
    path: 'publicaciones/:id',
    component: PublicacionDetalleComponent,
    canActivate: [authGuard],
  },
  {
    path: 'publicacion/:id',
    component: PublicacionDetalleComponent,
    canActivate: [authGuard],
  },
  {
    path: 'mi-perfil',
    component: MiPerfilComponent,
    canActivate: [authGuard],
  },
  {
    path: 'dashboard/usuarios',
    loadComponent: () =>
      import('./pages/dashboard-usuarios/dashboard-usuarios').then(
        (m) => m.DashboardUsuariosComponent,
      ),
    canActivate: [adminGuard],
  },
  {
    path: 'dashboard/estadisticas',
    loadComponent: () =>
      import('./pages/dashboard-estadisticas/dashboard-estadisticas').then(
        (m) => m.DashboardEstadisticasComponent,
      ),
    canActivate: [adminGuard],
  },
  { path: '**', redirectTo: '' },
];
