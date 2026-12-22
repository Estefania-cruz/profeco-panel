import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import Swal from 'sweetalert2';
import { RouterModule } from '@angular/router';
import { HttpClient, HttpClientModule } from '@angular/common/http';
import * as ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';
import { Router } from '@angular/router';

@Component({
  selector: 'app-bloqueo',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    HttpClientModule,
    RouterModule
  ],
  templateUrl: './bloqueo.component.html',
  styleUrls: ['./bloqueo.component.css']
})
export class BloqueoComponent implements OnInit {

  constructor(
    private http: HttpClient,
    private router: Router
  ) {}

  menuOpen = false;
  totalBloqueos = 0;

  numero: string = '';
  motivo: string = '';
  solicitante: string = '';

  bloqueos: any[] = [];

  ngOnInit(): void {
    this.listarBloqueos();
  }

  toggleMenu(){
    this.menuOpen = !this.menuOpen;
  }

  // =========================
  // GUARDAR
  // =========================
  guardarBloqueo(){
    if (!this.numero || !this.motivo) {
      Swal.fire({
        icon: 'warning',
        title: 'Campos requeridos',
        text: 'Por favor completa el número y el motivo.',
        confirmButtonColor: '#be0f34'
      });
      return;
    }

    const body = {
      numero: this.numero,
      motivo: this.motivo,
      solicitante: this.solicitante || 'N/A'
    };

    this.http.post(
      //'http://localhost:8082/api/bloqueo/guardar',
      'https://agente-selia-backend-production.up.railway.app/api/bloqueo/guardar',
      body,
      { responseType: 'text' }
    ).subscribe({
      next: () => {
        Swal.fire({
          icon: 'success',
          title: 'Bloqueo guardado',
          text: 'El número fue bloqueado correctamente en Google Drive',
          confirmButtonColor: '#be0f34'
        });

        this.numero = '';
        this.motivo = '';
        this.solicitante = '';

        this.listarBloqueos();
      },
      error: (err) => {
        console.log(err);
        Swal.fire({
          icon: 'error',
          title: 'Error',
          text: 'No se pudo guardar en Google Drive',
          confirmButtonColor: '#be0f34'
        });
      }
    });
  }

  // =========================
  // LISTAR
  // =========================
  listarBloqueos(){
    this.http.get<any[]>(
      //'http://localhost:8082/api/bloqueo/listar'
      'https://agente-selia-backend-production.up.railway.app/api/bloqueo/listar'
    ).subscribe({
      next: (resp) => {
        this.bloqueos = resp;
        this.totalBloqueos = resp.length;
      },
      error: (err) => {
        console.log(err);
      }
    });
  }

  // =========================
  // EXPORTAR EXCEL
  // =========================
  exportarExcel() {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Bloqueos Efectivale');

    worksheet.columns = [
      { key: 'index', width: 6 },
      { key: 'numero', width: 18 },
      { key: 'motivo', width: 30 },
      { key: 'largo', width: 10 }
    ];

    const data = this.bloqueos
      .filter(x => x && x.numero)
      .map((b, i) => ({
        index: i + 1,
        numero: b.numero ?? '',
        motivo: b.motivo ?? '',
        largo: b.numero ? b.numero.length : 10
      }));

    worksheet.mergeCells('A1:D1');
    const titleCell = worksheet.getCell('A1');
    titleCell.value = 'EFECTIVALE - BASE DE BLOQUEOS';
    titleCell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 16 };
    titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
    titleCell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFBE0F34' }
    };
    worksheet.getRow(1).height = 30;

    const header = worksheet.addRow(['#', 'Numero', 'Comentario', 'Largo']);
    header.eachCell(cell => {
      cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFBE0F34' }
      };
      cell.alignment = { horizontal: 'center', vertical: 'middle' };
    });

    data.forEach(d => {
      worksheet.addRow(d);
    });

    workbook.xlsx.writeBuffer().then(buffer => {
      const blob = new Blob([buffer], { type: 'application/octet-stream' });
      saveAs(blob, 'BD_Bloqueos_Actualizado.xlsx');
    });
  }

  logout(): void {
    localStorage.removeItem('token');
    localStorage.removeItem('usuario');
    sessionStorage.clear();
    this.router.navigate(['/login']);
  }

  // =========================
  // ELIMINAR (Con diseño moderno)
  // =========================
  async eliminar(id: number) {
    const result = await Swal.fire({
      title: '',
      html: `
        <div style="text-align: center; padding: 12px 6px; font-family: inherit;">
          <div style="
            width: 64px; height: 64px; background: #fff5f7; border: 2px solid #ffd1d6;
            border-radius: 50%; display: flex; align-items: center; justify-content: center;
            margin: 0 auto 18px auto; color: #be0f34; font-size: 26px;
            box-shadow: 0 6px 16px rgba(190, 15, 52, 0.12);
          ">
            <i class="fa-solid fa-triangle-exclamation"></i>
          </div>
          <h3 style="margin: 0 0 8px 0; color: #18181b; font-size: 18px; font-weight: 700;">
            ¿Estás seguro de eliminar?
          </h3>
          <p style="margin: 0; color: #71717a; font-size: 14px; line-height: 1.5; padding: 0 10px;">
            Esta acción eliminará permanentemente el registro de bloqueo de tu archivo en <strong>Google Drive</strong>.
          </p>
        </div>
      `,
      width: '460px',
      showCancelButton: true,
      confirmButtonText: '<i class="fa-solid fa-trash-can" style="margin-right: 6px;"></i> Sí, eliminar',
      cancelButtonText: '<i class="fa-solid fa-xmark" style="margin-right: 6px;"></i> Cancelar',
      confirmButtonColor: '#be0f34',
      cancelButtonColor: '#71717a',
      reverseButtons: true
    });

    if (result.isConfirmed) {
     // this.http.delete(`http://localhost:8082/api/bloqueo/eliminar/${id}`)

      this.http.delete(`https://agente-selia-backend-production.up.railway.app/api/bloqueo/eliminar/${id}`)
        .subscribe({
          next: () => {
            Swal.fire({
              title: '¡Eliminado!',
              text: 'El registro ha sido borrado correctamente.',
              icon: 'success',
              confirmButtonColor: '#be0f34',
              timer: 2000,
              timerProgressBar: true
            });
            this.listarBloqueos();
          },
          error: (err) => Swal.fire('Error', 'No se pudo eliminar: ' + err.message, 'error')
        });
    }
  }

  // =========================
  // EDITAR (Con diseño moderno)
  // =========================
  async editar(item: any) {
    const motivos = [
      "Bloqueo por queja", "Solicitado por TLMK", "Bloqueo por queja (Demanda Profeco)",
      "Bloqueo por agresion del usuario", "Bloqueo por insultos inbounds", "No para Profeco",
      "Bloqueo llamadas entrantes", "Otro"
    ];

    const optionsHtml = motivos.map(m =>
      `<option value="${m}" ${item.motivo === m ? 'selected' : ''}>${m}</option>`
    ).join('');

    const { value: formValues } = await Swal.fire({
      title: '',
      html: `
        <div style="text-align: left; padding: 10px 6px; font-family: inherit;">
          <div style="
            background: linear-gradient(135deg, #fff5f7 0%, #ffebee 100%);
            border: 1px solid #ffd1d6; border-radius: 12px; padding: 16px 18px; margin-bottom: 22px;
            display: flex; align-items: center; gap: 14px;
          ">
            <div style="
              background: #be0f34; color: white; width: 42px; height: 42px; border-radius: 10px;
              display: flex; align-items: center; justify-content: center; font-size: 18px;
            ">
              <i class="fa-solid fa-pen-to-square"></i>
            </div>
            <div>
              <h3 style="margin: 0; color: #18181b; font-size: 16px; font-weight: 700;">Editar Bloqueo</h3>
              <p style="margin: 3px 0 0 0; color: #71717a; font-size: 13px;">Modifica los campos para actualizar en Google Drive.</p>
            </div>
          </div>

          <div style="margin-bottom: 18px;">
            <label style="display: block; font-size: 13px; font-weight: 600; color: #3f3f46; margin-bottom: 8px;">Número</label>
            <input id="swal-numero" class="swal2-input" type="text" value="${item?.numero ?? ''}" style="width: 100% !important; margin: 0 !important; box-sizing: border-box; border: 1.5px solid #e4e4e7; border-radius: 10px; padding: 12px 14px; font-size: 14px; background: #fafafa;">
          </div>

          <div style="margin-bottom: 8px;">
            <label style="display: block; font-size: 13px; font-weight: 600; color: #3f3f46; margin-bottom: 8px;">Motivo / Comentario</label>
            <select id="swal-motivo" class="swal2-select" style="width: 100% !important; margin: 0 !important; box-sizing: border-box; border: 1.5px solid #e4e4e7; border-radius: 10px; padding: 10px 14px; font-size: 14px; background: #fafafa; height: 44px;">
              ${optionsHtml}
            </select>
          </div>
        </div>
      `,
      width: '520px',
      showCancelButton: true,
      confirmButtonText: '<i class="fa-solid fa-floppy-disk" style="margin-right: 6px;"></i> Guardar Cambios',
      cancelButtonText: '<i class="fa-solid fa-xmark" style="margin-right: 6px;"></i> Cancelar',
      confirmButtonColor: '#be0f34',
      cancelButtonColor: '#71717a',
      preConfirm: () => {
        const numero = (document.getElementById('swal-numero') as HTMLInputElement)?.value?.trim();
        const motivo = (document.getElementById('swal-motivo') as HTMLSelectElement)?.value;

        if (!numero) {
          Swal.showValidationMessage('Ingresa el número.');
          return false;
        }
        return { numero, motivo };
      }
    });

    if (!formValues) return;

    //this.http.put(`http://localhost:8082/api/bloqueo/editar/${item.idDesbloqueo}`, formValues)

this.http.put(`https://agente-selia-backend-production.up.railway.app/api/bloqueo/editar/${item.idDesbloqueo}`, formValues)
      .subscribe({
        next: () => {
          Swal.fire({
            icon: 'success',
            title: '¡Actualizado!',
            text: 'Modificado correctamente en Google Drive.',
            confirmButtonColor: '#be0f34'
          });
          this.listarBloqueos();
        },
        error: () => Swal.fire('Error', 'No se pudo actualizar', 'error')
      });
  }

  // =========================
  // PAGINACIÓN DE 25 EN 25
  // =========================
  paginaActualBloqueos: number = 1;
  registrosPorPaginaBloqueos: number = 25; // Configurado a 25
  mathMin = Math.min;

  get bloqueosPaginados() {
    const inicio = (this.paginaActualBloqueos - 1) * this.registrosPorPaginaBloqueos;
    const fin = inicio + this.registrosPorPaginaBloqueos;
    return this.bloqueos.slice(inicio, fin);
  }

  get totalPaginasBloqueos(): number {
    return Math.ceil(this.bloqueos.length / this.registrosPorPaginaBloqueos) || 1;
  }

  cambiarPaginaBloqueos(pagina: number) {
    if (pagina >= 1 && pagina <= this.totalPaginasBloqueos) {
      this.paginaActualBloqueos = pagina;
    }
  }

  obtenerPaginasVisiblesBloqueos(): number[] {
    const total = this.totalPaginasBloqueos;
    const actual = this.paginaActualBloqueos;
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