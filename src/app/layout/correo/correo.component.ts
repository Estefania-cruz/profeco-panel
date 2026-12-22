import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpClientModule } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import Swal from 'sweetalert2';
import { RouterModule } from '@angular/router';
import * as XLSX from 'xlsx';
import { Router } from '@angular/router';

@Component({
  selector: 'app-envio-correo',
  standalone: true,
  imports: [CommonModule, HttpClientModule, FormsModule, RouterModule],
  templateUrl: './correo.component.html',
  styleUrls: ['./correo.compnent.css']

})
export class EnvioCorreoComponent {

  loading = false;
  menuOpen = false;

  correo = {
    destinatario: '',
    cc: '',
    cco: '',
    asunto: '',
    mensaje: ''
  };
  historial: any[] = [];

  archivosExtra: File[] = [];
  estadoEnvio: string = '';

  constructor(private http: HttpClient,
    private router: Router
  ) { }

  toggleMenu() {
    this.menuOpen = !this.menuOpen;
  }
/*
  enviarCorreo() {

    if (this.loading) return;

    this.loading = true;

    Swal.fire({
      title: 'Enviando correo...',
      text: 'Generando archivos y enviando',
      allowOutsideClick: false,
      didOpen: () => Swal.showLoading()
    });

    const payload = {
      destinatario: this.correo.destinatario,
      cc: this.correo.cc,
      cco: this.correo.cco,
      asunto: this.correo.asunto,
      mensaje: this.correo.mensaje,
      archivos: [
        'bloque.xlsx',
        'desbloqueo.xlsx',
        'gestion.xlsx'
      ]
    };

    this.http.post(
      'http://localhost:8082/api/correo/enviar',
      payload
    ).subscribe({

      next: (resp: any) => {

        console.log(resp);

        this.estadoEnvio = 'Correo enviado correctamente';

        Swal.fire({
          icon: 'success',
          title: 'Correo enviado',
          text: resp.mensaje
        });

        this.correo = {
          destinatario: '',
          cc: '',
          cco: '',
          asunto: '',
          mensaje: ''
        };

        this.archivosExtra = [];

        this.loading = false;

      },

      error: (err) => {

        console.log(err);

        Swal.fire({
          icon: 'error',
          title: 'Error',
          text: err.error?.mensaje || 'No se pudo enviar'
        });

        this.loading = false;

      }

    });
  }
*/

enviarCorreo() {

    if (this.loading) return;

    this.loading = true;

    // Modal profesional con animación de pasos, consola y estado dinámico abajo
    Swal.fire({
      html: `
        <div style="font-family: inherit; text-align: left; padding: 10px;">
          <h3 style="font-size: 18px; font-weight: bold; color: #111827; text-align: center; margin-bottom: 4px;">
            Agente SELIA AI &bull; Envío de Correo
          </h3>
          <p style="font-size: 13px; color: #6b7280; text-align: center; margin-bottom: 24px;" id="correo-subtitle">
            Preparando y adjuntando archivos institucionales...
          </p>

          <!-- Pasos visuales -->
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; position: relative; padding: 0 10px;">
            <div style="position: absolute; top: 50%; left: 20px; right: 20px; height: 2px; background: #e5e7eb; z-index: 1; transform: translateY(-50%);"></div>
            
            <div id="step-adjuntar" style="position: relative; z-index: 2; background: white; padding: 8px; border-radius: 12px; border: 2px solid #10b981; text-align: center; width: 70px; box-shadow: 0 0 10px rgba(16,185,129,0.3);">
              <div style="font-size: 16px; color: #10b981;">📊</div>
              <div style="font-size: 9px; font-weight: bold; color: #10b981; margin-top: 2px;">ARCHIVOS</div>
            </div>

            <div id="step-payload" style="position: relative; z-index: 2; background: white; padding: 8px; border-radius: 12px; border: 2px solid #e5e7eb; text-align: center; width: 70px;">
              <div style="font-size: 16px; color: #9ca3af;">✉</div>
              <div style="font-size: 9px; font-weight: bold; color: #9ca3af; margin-top: 2px;">PAYLOAD</div>
            </div>

            <div id="step-smtp" style="position: relative; z-index: 2; background: white; padding: 8px; border-radius: 12px; border: 2px solid #e5e7eb; text-align: center; width: 70px;">
              <div style="font-size: 16px; color: #9ca3af;">🚀</div>
              <div style="font-size: 9px; font-weight: bold; color: #9ca3af; margin-top: 2px;">ENVÍO</div>
            </div>

            <div id="step-enviado" style="position: relative; z-index: 2; background: white; padding: 8px; border-radius: 12px; border: 2px solid #e5e7eb; text-align: center; width: 70px;">
              <div style="font-size: 16px; color: #9ca3af;">✔</div>
              <div style="font-size: 9px; font-weight: bold; color: #9ca3af; margin-top: 2px;">LISTO</div>
            </div>
          </div>

          <!-- Consola de comandos actualizadas con Profeco ZIP -->
          <div style="background: #0f172a; color: #e2e8f0; font-family: monospace; font-size: 13px; padding: 12px; border-radius: 12px; height: 100px; overflow-y: auto; text-align: left; margin-bottom: 16px;">
            <div style="color: #38bdf8;">&gt; [INFO] Consolidando reportes: bloque, desbloqueo, match y profeco.zip...</div>
            <div style="color: #64748b; margin-top: 4px;" id="correo-log-1">&gt; [STEP 1] Validando destinatarios y preparando payload...</div>
            <div style="color: #64748b; margin-top: 4px;" id="correo-log-2">&gt; [STEP 2] Conectando con servidor SMTP de Efectivale...</div>
          </div>

          <!-- Estado dinámico abajo de la animación -->
          <div id="estado-footer" style="background: #eff6ff; border: 1px solid #bfdbfe; color: #1e40af; padding: 10px 14px; border-radius: 10px; font-size: 13px; font-weight: 500; display: flex; align-items: center; justify-content: center; gap: 8px;">
            <i class="fa-solid fa-spinner fa-spin text-[#be0f34]"></i>
            <span>Procesando transmisión de correo corporativo...</span>
          </div>
        </div>
      `,
      showConfirmButton: false,
      allowOutsideClick: false,
      width: '520px',
      didOpen: () => {
        setTimeout(() => {
          const sPayload = document.getElementById('step-payload');
          const l1 = document.getElementById('correo-log-1');
          const subtitle = document.getElementById('correo-subtitle');
          if (sPayload) {
            sPayload.style.borderColor = '#10b981';
            sPayload.style.boxShadow = '0 0 10px rgba(16,185,129,0.3)';
            sPayload.children[0].setAttribute('style', 'font-size: 16px; color: #10b981;');
            sPayload.children[1].setAttribute('style', 'font-size: 9px; font-weight: bold; color: #10b981; margin-top: 2px;');
          }
          if (l1) {
            l1.style.color = '#facc15';
            l1.innerHTML = '&gt; [STEP 1] Payload estructurado correctamente con destinatario y CC...';
          }
          if (subtitle) subtitle.innerHTML = 'Construyendo estructura del correo...';
        }, 700);

        setTimeout(() => {
          const sSmtp = document.getElementById('step-smtp');
          const l2 = document.getElementById('correo-log-2');
          const subtitle = document.getElementById('correo-subtitle');
          if (sSmtp) {
            sSmtp.style.borderColor = '#3b82f6';
            sSmtp.style.boxShadow = '0 0 10px rgba(59,130,246,0.3)';
            sSmtp.children[0].setAttribute('style', 'font-size: 16px; color: #3b82f6;');
            sSmtp.children[1].setAttribute('style', 'font-size: 9px; font-weight: bold; color: #3b82f6; margin-top: 2px;');
          }
          if (l2) {
            l2.style.color = '#facc15';
            l2.innerHTML = '&gt; [STEP 2] Enviando mensaje y adjuntos vía API Java...';
          }
          if (subtitle) subtitle.innerHTML = 'Transmitiendo correo corporativo...';
        }, 1400);
      }
    });

    // 📌 Payload actualizado incluyendo el ZIP de Profeco
    const payload = {
      destinatario: this.correo.destinatario,
      cc: this.correo.cc,
      cco: this.correo.cco,
      asunto: this.correo.asunto,
      mensaje: this.correo.mensaje,
      archivos: [
        'bloque.xlsx',
        'desbloqueo.xlsx',
        'match.xlsx',
        'profeco.zip'
      ]
    };

    this.http.post(
      //'http://localhost:8082/api/correo/enviar',
      'https://agente-selia-backend-production.up.railway.app/api/correo/enviar',
      payload
    ).subscribe({

      next: (resp: any) => {

        console.log(resp);

        this.estadoEnvio = 'Correo enviado correctamente';

        // Pintar paso completado en la animación
        const sEnviado = document.getElementById('step-enviado');
        const subtitle = document.getElementById('correo-subtitle');
        const estadoFooter = document.getElementById('estado-footer');

        if (sEnviado) {
          sEnviado.style.borderColor = '#10b981';
          sEnviado.style.boxShadow = '0 0 10px rgba(16,185,129,0.3)';
          sEnviado.children[0].setAttribute('style', 'font-size: 16px; color: #10b981;');
          sEnviado.children[1].setAttribute('style', 'font-size: 9px; font-weight: bold; color: #10b981; margin-top: 2px;');
        }
        if (subtitle) subtitle.innerHTML = '¡Proceso finalizado!';

        if (estadoFooter) {
          estadoFooter.style.backgroundColor = '#ecfdf5';
          estadoFooter.style.borderColor = '#a7f3d0';
          estadoFooter.style.color = '#065f46';
          estadoFooter.innerHTML = `
            <div style="display: flex; align-items: center; justify-content: space-between; width: 100%;">
              <span style="display: flex; align-items: center; gap: 6px;">
                <i class="fa-solid fa-circle-check" style="color: #10b981; font-size: 14px;"></i> 
                <strong>Terminado y enviado</strong>
              </span>
              <button id="btn-cerrar-modal" style="background: #be0f34; color: white; border: none; padding: 6px 14px; border-radius: 8px; font-size: 13px; font-weight: 600; cursor: pointer; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
                Aceptar
              </button>
            </div>
          `;

          setTimeout(() => {
            const btnCerrar = document.getElementById('btn-cerrar-modal');
            if (btnCerrar) {
              btnCerrar.onclick = () => {
                Swal.close();
              };
            }
          }, 50);
        }

        this.correo = {
          destinatario: '',
          cc: '',
          cco: '',
          asunto: '',
          mensaje: ''
        };

        this.archivosExtra = [];
        this.loading = false;
      },

      error: (err) => {

        console.log(err);

        const estadoFooter = document.getElementById('estado-footer');
        const subtitle = document.getElementById('correo-subtitle');

        if (subtitle) subtitle.innerHTML = 'Error en el envío';

        if (estadoFooter) {
          estadoFooter.style.backgroundColor = '#fef2f2';
          estadoFooter.style.borderColor = '#fecaca';
          estadoFooter.style.color = '#991b1b';
          estadoFooter.innerHTML = `
            <div style="display: flex; align-items: center; justify-content: space-between; width: 100%;">
              <span><i class="fa-solid fa-triangle-exclamation"></i> ${err.error?.mensaje || 'No se pudo enviar el correo'}</span>
              <button id="btn-cerrar-error" style="background: #374151; color: white; border: none; padding: 6px 14px; border-radius: 8px; font-size: 13px; font-weight: 600; cursor: pointer;">
                Cerrar
              </button>
            </div>
          `;

          setTimeout(() => {
            const btnError = document.getElementById('btn-cerrar-error');
            if (btnError) {
              btnError.onclick = () => Swal.close();
            }
          }, 50);
        }

        this.loading = false;

      }

    });
  }

  seleccionarArchivos(event: any) {

    this.archivosExtra = Array.from(event.target.files);

  }

  logout(): void {
    // Eliminar datos de la sesión
    localStorage.removeItem('token');
    localStorage.removeItem('usuario');
    sessionStorage.clear();

    // Redirigir al login
    this.router.navigate(['/login']);
  }

}