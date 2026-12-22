import { Component, OnInit} from '@angular/core';
import {CommonModule} from '@angular/common';
import {FormsModule} from '@angular/forms';
import { HttpClient,HttpClientModule} from '@angular/common/http';
import { Router } from '@angular/router';
import {RouterModule} from '@angular/router';
import Swal from 'sweetalert2';
import * as ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';

// =========================
// INTERFACE
// =========================
interface Solicitud {
  idBloqueo: number;
  numero: string;
  comentario: string;  
  bloqueado: string;  
  largo: string;
  fechaSolicitud: string;
  estatus: string;      
}

@Component({
  selector: 'app-desbloqueo',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    HttpClientModule,
    RouterModule
  ],
  templateUrl: './desbloqueo.component.html',
  styleUrls: ['./desbloqueo.component.css']
})
export class DesbloqueoComponent implements OnInit {

  // =========================
  // VARIABLES (Alineadas con el HTML)
  // =========================
  telefono: string = '';
  comentario: string = '';  // Antes solicitante
  bloqueado: string = '';   // Antes justificacion
  totalDesbloqueos = 0;

  solicitudes: Solicitud[] = [];
  desbloqueos: Solicitud[] = [];

  constructor(
    private http: HttpClient,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.obtenerSolicitudes();
  }

  // =========================
  // GUARDAR SOLICITUD
  // =========================
  guardarSolicitud() {
    if (
      !this.telefono ||
      !this.comentario ||
      !this.bloqueado
    ) {
      Swal.fire({
        icon: 'warning',
        title: 'Campos requeridos',
        text: 'Complete todos los campos',
        confirmButtonColor: '#be0f34'
      });
      return;
    }

    const regexTelefono = /^[0-9]+$/;
    if (!regexTelefono.test(this.telefono)) {
      Swal.fire({
        icon: 'error',
        title: 'Número inválido',
        text: 'El teléfono solo debe contener números',
        confirmButtonColor: '#be0f34'
      });
      return;
    }

    // Body adaptado para enviar los campos correctos a Java / Google Drive
    const body = {
      numero: this.telefono,
      justificacion: this.comentario, // El backend lo mapea a Comentario
      solicitante: this.bloqueado     // El backend lo recibe como solicitante/estatus
    };

    this.http.post<any>(
      //'http://localhost:8082/api/desbloqueo/guardar',
       'https://agente-selia-backend-production.up.railway.app/api/desbloqueo/guardar',
      body
    ).subscribe({
      next: (resp) => {
        Swal.fire({
          icon: 'success',
          title: 'Solicitud guardada',
          text: 'La solicitud se registró correctamente en Google Drive',
          confirmButtonColor: '#be0f34'
        });

        this.telefono = '';
        this.comentario = '';
        this.bloqueado = '';

        this.obtenerSolicitudes();
      },
      error: (error) => {
        console.log(error);
        Swal.fire({
          icon: 'error',
          title: 'Error',
          text: 'No se pudo guardar la solicitud',
          confirmButtonColor: '#be0f34'
        });
      }
    });
  }

  // =========================
  // LISTAR SOLICITUDES
  // =========================
  obtenerSolicitudes() {
    this.http.get<Solicitud[]>(
      //'http://localhost:8082/api/desbloqueo/listar'
      'https://agente-selia-backend-production.up.railway.app/api/desbloqueo/listar'
    ).subscribe({
      next: (resp) => {
        this.solicitudes = resp;
        this.desbloqueos = resp;
        this.totalDesbloqueos = resp.length;
      },
      error: (error) => {
        console.log(error);
      }
    });
  }

  validarLongitud() {
    if (!this.telefono) return;
    let valor = this.telefono.toString().replace(/[^0-9]/g, '');
    if (valor.length > 12) {
      valor = valor.substring(0, 12);
    }
    if (this.telefono !== valor) {
      this.telefono = valor;
    }
  }

  exportarExcel() {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Desbloqueos Efectivale');

    worksheet.columns = [
      { key: 'index', width: 6 },
      { key: 'numero', width: 18 },
      { key: 'comentario', width: 30 },
      { key: 'bloqueado', width: 12 },
      { key: 'fecha', width: 22 },
      { key: 'largo', width: 10 }
    ];

    const data = this.desbloqueos
      .filter(x => x && x.numero)
      .map((b, i) => ({
        index: i + 1,
        numero: b.numero ?? '',
        comentario: b.comentario ?? '',
        bloqueado: b.bloqueado ?? '',
        fecha: b.fechaSolicitud ?? '',
        largo: b.numero ? b.numero.length : 10
      }));

    worksheet.mergeCells('A1:F1');
    const titleCell = worksheet.getCell('A1');
    titleCell.value = 'EFECTIVALE - BASE DE DESBLOQUEOS';
    titleCell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 16 };
    titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
    titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFBE0F34' } };
    worksheet.getRow(1).height = 30;

    const header = worksheet.addRow(['#', 'Numero', 'Comentario', 'Bloqueado', 'Fecha_solicitud', 'Largo']);
    header.eachCell(cell => {
      cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFBE0F34' } };
      cell.alignment = { horizontal: 'center', vertical: 'middle' };
    });

    data.forEach(d => {
      worksheet.addRow(d);
    });

    workbook.xlsx.writeBuffer().then(buffer => {
      const blob = new Blob([buffer], { type: 'application/octet-stream' });
      saveAs(blob, 'BD_Desbloqueos_Actualizado.xlsx');
    });
  }

  menuOpen = false;
  toggleMenu() {
    this.menuOpen = !this.menuOpen;
  }

  logout(): void {
    localStorage.removeItem('token');
    localStorage.removeItem('usuario');
    sessionStorage.clear();
    this.router.navigate(['/login']);
  }

  async eliminar(id: number) {
    const result = await Swal.fire({
      title: '',
      html: `
        <div style="text-align: center; padding: 12px 6px; font-family: inherit;">
          
          <!-- Icono de Advertencia Estilizado -->
          <div style="
            width: 64px;
            height: 64px;
            background: #fff5f7;
            border: 2px solid #ffd1d6;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            margin: 0 auto 18px auto;
            color: #be0f34;
            font-size: 26px;
            box-shadow: 0 6px 16px rgba(190, 15, 52, 0.12);
          ">
            <i class="fa-solid fa-triangle-exclamation"></i>
          </div>

          <!-- Título y Descripción -->
          <h3 style="
            margin: 0 0 8px 0;
            color: #18181b;
            font-size: 18px;
            font-weight: 700;
          ">
            ¿Estás seguro de eliminar?
          </h3>
          <p style="
            margin: 0;
            color: #71717a;
            font-size: 14px;
            line-height: 1.5;
            padding: 0 10px;
          ">
            Esta acción eliminará permanentemente el registro seleccionado de tu archivo en <strong>Google Drive</strong>. Esta acción no se puede revertir.
          </p>

        </div>
      `,
      width: '460px',
      showCancelButton: true,
      confirmButtonText: '<i class="fa-solid fa-trash-can" style="margin-right: 6px;"></i> Sí, eliminar',
      cancelButtonText: '<i class="fa-solid fa-xmark" style="margin-right: 6px;"></i> Cancelar',
      confirmButtonColor: '#be0f34',
      cancelButtonColor: '#71717a',
      buttonsStyling: true,
      reverseButtons: true, // Pone el botón de cancelar a la izquierda y el de acción a la derecha por seguridad
      customClass: {
        popup: 'custom-swal-popup',
        confirmButton: 'custom-swal-confirm-btn',
        cancelButton: 'custom-swal-cancel-btn'
      }
    });

    if (result.isConfirmed) {
      //this.http.delete(`http://localhost:8082/api/desbloqueo/eliminar/${id}`)
this.http.delete(` https://agente-selia-backend-production.up.railway.app/api/desbloqueo/eliminar/${id}`)
     
        .subscribe({
          next: () => {
            Swal.fire({
              title: '¡Eliminado!',
              text: 'La solicitud ha sido borrada correctamente.',
              icon: 'success',
              confirmButtonColor: '#be0f34',
              timer: 2000,
              timerProgressBar: true
            });
            this.obtenerSolicitudes();
          },
          error: (err) => {
            Swal.fire({
              title: 'Error',
              text: 'No se pudo eliminar: ' + err.message,
              icon: 'error',
              confirmButtonColor: '#be0f34'
            });
          }
        });
    }
  }
  async editar(item: any) {
    const { value: formValues } = await Swal.fire({
      title: '',
      html: `
        <div style="text-align: left; padding: 10px 6px; font-family: inherit;">
          
          <!-- Encabezado del Modal -->
          <div style="
            background: linear-gradient(135deg, #fff5f7 0% #ffebee 100%);
            border: 1px solid #ffd1d6;
            border-radius: 12px;
            padding: 16px 18px;
            margin-bottom: 22px;
            display: flex;
            align-items: center;
            gap: 14px;
          ">
            <div style="
              background: #be0f34;
              color: white;
              width: 42px;
              height: 42px;
              border-radius: 10px;
              display: flex;
              align-items: center;
              justify-content: center;
              font-size: 18px;
              box-shadow: 0 4px 10px rgba(190, 15, 52, 0.25);
            ">
              <i class="fa-solid fa-pen-to-square"></i>
            </div>
            <div>
              <h3 style="margin: 0; color: #18181b; font-size: 16px; font-weight: 700;">Editar Solicitud</h3>
              <p style="margin: 3px 0 0 0; color: #71717a; font-size: 13px;">Modifica los campos necesarios para actualizar el registro.</p>
            </div>
          </div>

          <!-- Campo Número -->
          <div style="margin-bottom: 18px;">
            <label style="
              display: flex;
              align-items: center;
              gap: 8px;
              font-size: 13px;
              font-weight: 600;
              color: #3f3f46;
              margin-bottom: 8px;
            ">
              <i class="fa-solid fa-phone" style="color: #be0f34; font-size: 12px;"></i>
              Número Telefónico
            </label>
            <input 
              id="swal-numero" 
              class="swal2-input" 
              type="text" 
              value="${item?.numero ?? ''}" 
              placeholder="Ej. 5512345678"
              style="
                width: 100% !important;
                margin: 0 !important;
                box-sizing: border-box;
                border: 1.5px solid #e4e4e7;
                border-radius: 10px;
                padding: 12px 14px;
                font-size: 14px;
                color: #27272a;
                background-color: #fafafa;
                transition: all 0.2s ease;
                box-shadow: none !important;
              "
              onfocus="this.style.borderColor='#be0f34'; this.style.backgroundColor='#fff'; this.style.boxShadow='0 0 0 3px rgba(190,15,52,0.1)'"
              onblur="this.style.borderColor='#e4e4e7'; this.style.backgroundColor='#fafafa'; this.style.boxShadow='none'"
            >
          </div>

          <!-- Campo Comentario -->
          <div style="margin-bottom: 8px;">
            <label style="
              display: flex;
              align-items: center;
              gap: 8px;
              font-size: 13px;
              font-weight: 600;
              color: #3f3f46;
              margin-bottom: 8px;
            ">
              <i class="fa-solid fa-comment-dots" style="color: #be0f34; font-size: 12px;"></i>
              Comentario
            </label>
            <input 
              id="swal-comentario" 
              class="swal2-input" 
              type="text" 
              value="${item?.comentario ?? ''}" 
              placeholder="Escribe el comentario..."
              style="
                width: 100% !important;
                margin: 0 !important;
                box-sizing: border-box;
                border: 1.5px solid #e4e4e7;
                border-radius: 10px;
                padding: 12px 14px;
                font-size: 14px;
                color: #27272a;
                background-color: #fafafa;
                transition: all 0.2s ease;
                box-shadow: none !important;
              "
              onfocus="this.style.borderColor='#be0f34'; this.style.backgroundColor='#fff'; this.style.boxShadow='0 0 0 3px rgba(190,15,52,0.1)'"
              onblur="this.style.borderColor='#e4e4e7'; this.style.backgroundColor='#fafafa'; this.style.boxShadow='none'"
            >
          </div>

        </div>
      `,
      width: '520px',
      focusConfirm: false,
      showCancelButton: true,
      confirmButtonText: '<i class="fa-solid fa-floppy-disk" style="margin-right: 6px;"></i> Guardar Cambios',
      cancelButtonText: '<i class="fa-solid fa-xmark" style="margin-right: 6px;"></i> Cancelar',
      confirmButtonColor: '#be0f34',
      cancelButtonColor: '#71717a',
      buttonsStyling: true,
      customClass: {
        popup: 'custom-swal-popup',
        confirmButton: 'custom-swal-confirm-btn',
        cancelButton: 'custom-swal-cancel-btn'
      },
      preConfirm: () => {
        const numero = (document.getElementById('swal-numero') as HTMLInputElement)?.value?.trim();
        const comentario = (document.getElementById('swal-comentario') as HTMLInputElement)?.value?.trim();

        if (!numero || !comentario) {
          Swal.showValidationMessage('Por favor completa todos los campos obligatorios.');
          return false;
        }
        return { numero, justificacion: comentario };
      }
    });

    if (!formValues) return;

    const objetoActualizado = {
      ...item,
      numero: formValues.numero,
      justificacion: formValues.justificacion
    };

    this.ejecutarPut(objetoActualizado);
  }

  ejecutarPut(item: any) {
    //this.http.put(`http://localhost:8082/api/desbloqueo/editar/${item.idBloqueo}`, item)
    this.http.put(`https://agente-selia-backend-production.up.railway.app/api/desbloqueo/editar/${item.idBloqueo}`, item)
      .subscribe({
        next: () => {
          Swal.fire('¡Éxito!', 'Actualizado correctamente en Google Drive', 'success');
          this.obtenerSolicitudes();
        },
        error: () => {
          Swal.fire('Error', 'No se pudo actualizar', 'error');
        }
      });
  }

  // Paginación de 25 en 25
  paginaActualSolicitudes: number = 1;
  registrosPorPaginaSolicitudes: number = 25; 
  mathMin = Math.min;

  get solicitudesPaginadas() {
    const inicio = (this.paginaActualSolicitudes - 1) * this.registrosPorPaginaSolicitudes;
    const fin = inicio + this.registrosPorPaginaSolicitudes;
    return this.solicitudes.slice(inicio, fin);
  }

  get totalPaginasSolicitudes(): number {
    return Math.ceil(this.solicitudes.length / this.registrosPorPaginaSolicitudes) || 1;
  }

  cambiarPaginaSolicitudes(pagina: number) {
    if (pagina >= 1 && pagina <= this.totalPaginasSolicitudes) {
      this.paginaActualSolicitudes = pagina;
    }
  }

  obtenerPaginasVisiblesSolicitudes(): number[] {
    const total = this.totalPaginasSolicitudes;
    const actual = this.paginaActualSolicitudes;
    const paginas: number[] = [];
    
    let inicio = Math.max(1, actual - 2);
    let fin = Math.min(total, actual + 2);

    if (actual <= 3) {
      fin = Math.min(5, total);
    } else if (actual >= total - 2) {
      inicio = Math.max(1, total - 4);
    }

    for (let i = inicio; i <= fin; i++) {
      paginas.push(i);
    }
    return paginas;
  }
}