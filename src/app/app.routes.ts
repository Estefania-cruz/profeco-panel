import { Routes } from '@angular/router';
//import { authGuard } from './guards/auth.guard';

import { LoginComponent } from './login/login.component';
import { TokenComponent } from './token/token.component';
import { RecuperarComponent } from './recuperar/recuperar.component';

import { DashboardComponent } from './layout/dashboard/dashboard.component';
import { ProfecozipComponent } from './layout/profecozip/profecozip.component';
import { DesbloqueoComponent } from './layout/desbloqueo/desbloqueo.component';
import { BloqueoComponent } from './layout/bloqueo/bloqueo.component';
import { MatchComponent } from './layout/match/match.component';
import { EnvioCorreoComponent } from './layout/correo/correo.component';

export const routes: Routes = [
    
    {path: 'login',component: LoginComponent},
    {path: 'token',component: TokenComponent},
    {path: 'recuperar',component: RecuperarComponent},

    {path: '',redirectTo: 'login',pathMatch: 'full'},
    

    {path: 'dashboard', component: DashboardComponent},
    {path: 'profeco', component: ProfecozipComponent},
    {path: 'desbloqueo', component: DesbloqueoComponent},
    {path: 'bloqueo', component: BloqueoComponent},
    {path: 'match',component: MatchComponent},
    {path: 'correo',component: EnvioCorreoComponent},

  {path: '**',redirectTo: 'login'}
];