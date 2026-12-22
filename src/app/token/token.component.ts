
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import Swal from 'sweetalert2';
import { HttpClient, HttpClientModule } from '@angular/common/http';
import { Router } from '@angular/router';
@Component({
  selector: 'app-token',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    HttpClientModule
  ],
  templateUrl: './token.component.html',
  styleUrls: ['./token.component.css']
})
export class TokenComponent {

  codigo: string = '';
  errorMensaje: string = '';
loading: boolean = false;

  constructor(
    private http: HttpClient,
  private router: Router
  ) {}

  verificarToken() {

    const body = {
      codigo: this.codigo
    };

    this.http.post<any>(
      //'http://localhost:8082/api/auth/verificar-token',
      'https://agente-selia-backend-production.up.railway.app/api/auth/verificar-token',
      body
    ).subscribe({

      next: (resp) => {

        console.log(resp);

        if(resp.success){

  localStorage.setItem('token', 'logueado');


          Swal.fire({
            icon: 'success',
            title: 'Token Correcto',
            text: 'Acceso autorizado',
            confirmButtonColor: '#be0f34'
          });

       setTimeout(() => {

  this.router.navigate(['/dashboard']);

}, 1500);

        } else {

          Swal.fire({
            icon: 'error',
            title: 'Token Incorrecto',
            text: resp.mensaje,
            confirmButtonColor: '#be0f34'
          });

        }

      },

      error: (error) => {

        console.log(error);

        Swal.fire({
          icon: 'error',
          title: 'Error',
          text: 'No se pudo validar el token',
          confirmButtonColor: '#be0f34'
        });

      }

    });

  }
  reenviarCodigo(): void {

    this.errorMensaje = '';

    // Aquí va posteriormente el envío de un nuevo código

}

}