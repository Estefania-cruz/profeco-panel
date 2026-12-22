import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClientModule, HttpClient } from '@angular/common/http';
import Swal from 'sweetalert2';
import { Router,RouterModule } from '@angular/router';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    HttpClientModule,
    RouterModule
  ],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class LoginComponent {

  usuario: string = '';
  password: string = '';
 errorMensaje = '';
  constructor(
    private http: HttpClient,
    private router: Router
  ) {}
/*
  login() {

    const body = {
      usuario: this.usuario,
      password: this.password
    };

    this.http.post<any>(
      //'http://localhost:8082/api/auth/login',
      'https://agente-selia-backend-production.up.railway.app/api/auth/login',
      body
    ).subscribe({

      next: (resp) => {

        console.log("RESPUESTA BACKEND:", resp);

        if(resp.success){

          Swal.fire({
            icon: 'success',
            title: 'Bienvenido',
            text: resp.nombre,
            confirmButtonColor: '#be0f34'
          });

          localStorage.setItem(
            'usuario',
            JSON.stringify(resp)
          );

          setTimeout(() => {

            this.router.navigate(['/token']);

          }, 1500);

        } else {

          Swal.fire({
            icon: 'error',
            title: 'Error',
            text: resp.mensaje,
            confirmButtonColor: '#be0f34'
          });

        }

      },

      error: () => {

        Swal.fire({
          icon: 'error',
          title: 'Error servidor',
          text: 'No se pudo conectar al backend',
          confirmButtonColor: '#be0f34'
        });

      }

    });

  }*/
 login() {

    const body = {
      usuario: this.usuario,
      password: this.password
    };

    this.http.post<any>(
      'https://agente-selia-backend-production.up.railway.app/api/auth/login',
      body
    ).subscribe({

      next: (resp) => {

        console.log("RESPUESTA BACKEND:", resp);

        if(resp.success){

          // MUESTRA EL CÓDIGO GENERADO EN EL SWEETALERT
          Swal.fire({
            icon: 'success',
            title: `¡Bienvenido ${resp.nombre}!`,
            html: `
              <p style="font-size: 15px; color: #52525b; margin-bottom: 10px;">
                Se ha generado tu código de acceso:
              </p>
              <div style="background-color: #fef2f2; border: 2px dashed #be0f34; padding: 12px; border-radius: 8px; margin: 10px 0;">
                <b style="font-size: 24px; color: #be0f34; letter-spacing: 4px;">${resp.mensaje.split('Token: ')[1] || resp.mensaje}</b>
              </div>
              <p style="font-size: 12px; color: #71717a;">Ingrésalo en la siguiente pantalla para ingresar.</p>
            `,
            confirmButtonText: 'Continuar a Verificación',
            confirmButtonColor: '#be0f34'
          }).then(() => {

            // GUARDA LA SESIÓN Y REDIRIGE AL CONFIRMAR LA ALERTA
            localStorage.setItem(
              'usuario',
              JSON.stringify(resp)
            );

            this.router.navigate(['/token']);

          });

        } else {

          Swal.fire({
            icon: 'error',
            title: 'Error',
            text: resp.mensaje,
            confirmButtonColor: '#be0f34'
          });

        }

      },

      error: () => {

        Swal.fire({
          icon: 'error',
          title: 'Error servidor',
          text: 'No se pudo conectar al backend',
          confirmButtonColor: '#be0f34'
        });

      }

    });

  }


  verPassword: boolean = false;

togglePassword(): void {
  this.verPassword = !this.verPassword;
}

}