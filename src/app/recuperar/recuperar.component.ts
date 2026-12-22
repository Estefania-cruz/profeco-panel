import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpClientModule } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-recuperar',
  standalone: true,
  imports: [CommonModule, HttpClientModule, FormsModule, RouterModule],
  templateUrl: './recuperar.component.html',
  styleUrls: ['./recuperar.component.css']
})
export class RecuperarComponent {

  correo: string = '';
  nuevaPassword: string = '';
  loading: boolean = false;
  verPassword: boolean = false;
  errorMensaje: string = '';

  constructor(private http: HttpClient, private router: Router) {}

  togglePassword(): void {
    this.verPassword = !this.verPassword;
  }

  // Validaciones en tiempo real
  get tieneLongitud(): boolean {
    return this.nuevaPassword.length >= 10;
  }

  get tieneMayuscula(): boolean {
    return /[A-Z]/.test(this.nuevaPassword);
  }

  get tieneNumero(): boolean {
    return /\d/.test(this.nuevaPassword);
  }

  get tieneSimbolo(): boolean {
    return /[@$!%*?&._-]/.test(this.nuevaPassword);
  }

  esValida(): boolean {
    return this.tieneLongitud && this.tieneMayuscula && this.tieneNumero && this.tieneSimbolo && this.correo.trim() !== '';
  }

  actualizarPassword() {
    if (!this.esValida() || this.loading) return;

    this.loading = true;

    Swal.fire({
      title: 'Actualizando contraseña',
      text: 'Espere un momento por favor...',
      allowOutsideClick: false,
      didOpen: () => Swal.showLoading()
    });

    const payload = {
      usuario: this.correo,
      password: this.nuevaPassword
    };

    //this.http.post('http://localhost:8082/api/auth/recuperar', payload).subscribe({
      this.http.post('https://agente-selia-backend-production.up.railway.app/api/auth/recuperar', payload).subscribe({
      next: (resp: any) => {
        this.loading = false;
        Swal.fire({
          icon: 'success',
          title: '¡Contraseña actualizada!',
          text: resp.mensaje || 'Tu contraseña ha sido modificada con éxito.',
          confirmButtonColor: '#be0f34'
        }).then(() => {
          this.router.navigate(['/login']);
        });
      },
      error: (err) => {
        this.loading = false;
        Swal.fire({
          icon: 'error',
          title: 'Error',
          text: err.error?.mensaje || 'No se pudo actualizar la contraseña.',
          confirmButtonColor: '#be0f34'
        });
      }
    });
  }
}