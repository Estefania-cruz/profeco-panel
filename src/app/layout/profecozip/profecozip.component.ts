import {
    Component,
    OnInit,
    ViewChild,
    ElementRef
} from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import {
    HttpClient,
    HttpClientModule
} from '@angular/common/http';
import { RouterModule } from '@angular/router';
import Swal from 'sweetalert2';

interface Archivo {
    id: string;
    name: string;
    contentType: string;
    size: string;
    updated: string;
}

@Component({
    selector: 'app-profecozip',
    standalone: true,
    imports: [
        CommonModule,
        HttpClientModule,
        RouterModule
    ],
    templateUrl: './profecozip.component.html',
    styleUrls: ['./profecozip.component.css']
})
export class ProfecozipComponent implements OnInit {

    @ViewChild('fileInput')
    fileInput!: ElementRef;
@ViewChild('fileActualInput') fileActualInput!: ElementRef;
    @ViewChild('fileHistoricoInput') fileHistoricoInput!: ElementRef;
   archivoSeleccionado: File | null = null;
    nombreArchivo: string = '';
archivosDisponibles: any[] = [];
    archivoActualSeleccionado: File | null = null;
    nombreActualArchivo: string = '';

    archivoHistoricoSeleccionado: File | null = null;
    nombreHistoricoArchivo: string = '';

    archivos: Archivo[] = [];
    menuOpen = false;

    constructor(
        private http: HttpClient,
        private router: Router
    ) { }

    ngOnInit(): void {
        this.obtenerArchivos();
        this.cargarArchivos();
    }

    toggleMenu() {
        this.menuOpen = !this.menuOpen;
    }


   seleccionarArchivo(event: any) {
        const file = event.target.files[0];
        if (file) {
            this.archivoSeleccionado = file;
            this.nombreArchivo = file.name;
        }
    }

seleccionarArchivoActual(event: any) {
        const file = event.target.files[0];
        if (file) {
            this.archivoActualSeleccionado = file;
            this.nombreActualArchivo = file.name;
        }
    }

    seleccionarArchivoHistorico(event: any) {
        const file = event.target.files[0];
        if (file) {
            this.archivoHistoricoSeleccionado = file;
            this.nombreHistoricoArchivo = file.name;
        }
    }

subirArchivo() {
        if (!this.archivoSeleccionado) {
            Swal.fire({
                icon: 'warning',
                title: 'Archivo requerido',
                text: 'Seleccione un archivo',
                confirmButtonColor: '#be0f34'
            });
            return;
        }

        const formData = new FormData();
        formData.append('archivo', this.archivoSeleccionado);

        this.http.post<any>(
            //'http://localhost:8082/api/profeco/subir',
            'https://agente-selia-backend-production.up.railway.app/api/profeco/subir',
            formData
        ).subscribe({
            next: (resp) => {
                if (resp.success) {
                    Swal.fire({
                        icon: 'success',
                        title: '¡Sincronizado!',
                        text: resp.mensaje,
                        confirmButtonColor: '#be0f34'
                    });
                    this.obtenerArchivos();
                    this.archivoSeleccionado = null;
                    this.nombreArchivo = '';
                    if (this.fileInput) this.fileInput.nativeElement.value = '';
                } else {
                    Swal.fire({
                        icon: 'warning',
                        title: 'Aviso',
                        text: resp.mensaje,
                        confirmButtonColor: '#be0f34'
                    });
                }
            },
            error: () => {
                Swal.fire({ icon: 'error', title: 'Error', text: 'No se pudo subir el archivo', confirmButtonColor: '#be0f34' });
            }
        });
    }

    // ==========================================
    // ACTUALIZAR PROFECO ACTUAL (Con Animación)
    // ==========================================
    actualizarProfecoActual() {
        if (!this.archivoActualSeleccionado) {
            Swal.fire({ icon: 'warning', title: 'ZIP requerido', text: 'Selecciona el archivo ZIP de Profeco Actual', confirmButtonColor: '#be0f34' });
            return;
        }

        Swal.fire({
            title: 'Actualizando carpeta...',
            text: 'Cargando datos, espera por favor...',
            allowOutsideClick: false,
            didOpen: () => {
                Swal.showLoading();
            }
        });

        const formData = new FormData();
        formData.append('archivo', this.archivoActualSeleccionado);

        //this.http.post<any>('http://localhost:8082/api/profeco/actualizar-actual', formData).subscribe({
            this.http.post<any>('https://agente-selia-backend-production.up.railway.app/api/profeco/actualizar-actual', formData).subscribe({
            next: (resp) => {
                if (resp.success) {
                    Swal.fire({
                        icon: 'success',
                        title: '¡Actualizado con éxito!',
                        text: 'La carpeta Profeco Actual fue reemplazada y descomprimida correctamente en Google Drive.',
                        confirmButtonColor: '#be0f34'
                    });
                    this.archivoActualSeleccionado = null;
                    this.nombreActualArchivo = '';
                    if (this.fileActualInput) this.fileActualInput.nativeElement.value = '';
                    this.obtenerArchivos();
                } else {
                    Swal.fire({ icon: 'error', title: 'Error', text: resp.mensaje, confirmButtonColor: '#be0f34' });
                }
            },
            error: (err) => {
                Swal.fire({ icon: 'error', title: 'Error de servidor', text: err.message, confirmButtonColor: '#be0f34' });
            }
        });
    }

    // ============================================
    // ACTUALIZAR PROFECO HISTÓRICO (Con Animación)
    // ============================================
    actualizarProfecoHistorico() {
        if (!this.archivoHistoricoSeleccionado) {
            Swal.fire({ icon: 'warning', title: 'ZIP requerido', text: 'Selecciona el archivo ZIP de Profeco Histórico', confirmButtonColor: '#be0f34' });
            return;
        }

        Swal.fire({
            title: 'Actualizando carpeta histórica...',
            text: 'Cargando datos, espera por favor...',
            allowOutsideClick: false,
            didOpen: () => {
                Swal.showLoading();
            }
        });

        const formData = new FormData();
        formData.append('archivo', this.archivoHistoricoSeleccionado);

        //this.http.post<any>('http://localhost:8082/api/profeco/actualizar-historico', formData).subscribe({
            this.http.post<any>('https://agente-selia-backend-production.up.railway.app/api/profeco/actualizar-historico', formData).subscribe({
            next: (resp) => {
                if (resp.success) {
                    Swal.fire({
                        icon: 'success',
                        title: '¡Actualizado con éxito!',
                        text: 'La carpeta Profeco Histórico fue reemplazada y descomprimida correctamente en Google Drive.',
                        confirmButtonColor: '#be0f34'
                    });
                    this.archivoHistoricoSeleccionado = null;
                    this.nombreHistoricoArchivo = '';
                    if (this.fileHistoricoInput) this.fileHistoricoInput.nativeElement.value = '';
                    this.obtenerArchivos();
                } else {
                    Swal.fire({ icon: 'error', title: 'Error', text: resp.mensaje, confirmButtonColor: '#be0f34' });
                }
            },
            error: (err) => {
                Swal.fire({ icon: 'error', title: 'Error de servidor', text: err.message, confirmButtonColor: '#be0f34' });
            }
        });
    }
    obtenerArchivos() {
        this.http.get<Archivo[]>(
            //'http://localhost:8082/api/profeco/listar'
            'https://agente-selia-backend-production.up.railway.app/api/profeco/listar'
        ).subscribe({
            next: (resp) => {
                this.archivos = resp;
            },
            error: (error) => {
                console.log(error);
            }
        });
    }

    logout(): void {
        localStorage.removeItem('token');
        localStorage.removeItem('usuario');
        sessionStorage.clear();
        this.router.navigate(['/login']);
    }

cargarArchivos(): void {
    console.log('[PROFECO] Solicitando lista de archivos disponibles...');
    //const url = 'http://localhost:8082/api/profeco/listar';
   const url = 'https://agente-selia-backend-production.up.railway.app/api/profeco/listar';
    this.http.get<any[]>(url).subscribe({
      next: (data) => {
        console.log('[PROFECO] Archivos recibidos:', data);
        this.archivosDisponibles = data || [];
      },
      error: (err) => {
        console.error('[PROFECO ERROR] No se pudo obtener la lista de archivos:', err);
      }
    });
  }

}