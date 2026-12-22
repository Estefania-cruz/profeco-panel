import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { HttpClient, HttpClientModule } from '@angular/common/http';
import { FormsModule } from '@angular/forms'; 
import Swal from 'sweetalert2';

@Component({
  selector: 'app-match',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    HttpClientModule,
    FormsModule
  ],
  templateUrl: './match.component.html',
  styleUrls: ['./match.component.css']
})
export class MatchComponent implements OnInit {

  menuOpen = false;
  loading = false;
  listaDuplicados: any[] = [];
  busquedaTelefono: string = '';
totalConRepetidos: number = 0;
totalUnicos: number = 0;
  repetidos: number = 0;
  // Variables para la paginación
  paginaActual: number = 1;
  registrosPorPagina: number = 10;
  mathMin = Math.min;

  constructor(
    private http: HttpClient,
    private router: Router
  ) {}

  ngOnInit(): void {
    console.log('[INIT] MatchComponent inicializado correctamente.');
    this.cargarDuplicados(); 
    this.obtenerTotales();
  }

  toggleMenu(): void {
    this.menuOpen = !this.menuOpen;
  }
obtenerTotales(): void {
    //this.http.get<any>('http://localhost:8082/api/profeco/totales').subscribe({

      this.http.get<any>('https://agente-selia-backend-production.up.railway.app/api/profeco/totales').subscribe({
      next: (data) => {
        this.totalConRepetidos = data.totalConRepetidos ?? 0;
        this.totalUnicos = data.totalUnicos ?? 0;
        this.repetidos = data.repetidos ?? 0;
      },
      error: (err) => {
        console.error('Error al obtener los totales de PROFECO:', err);
      }
    });
  }

// ==========================================================
  // EJECUTAR MATCH Y PROCESAR EN GOOGLE DRIVE
  // ==========================================================
  realizarCruce(duracionSegundosPrueba?: number): void {
    if (this.loading) {
      console.warn('[MATCH] El proceso ya se encuentra en ejecución.');
      return;
    }

    this.loading = true;
    console.log('[MATCH] 🚀 Ejecutando script de procesamiento PROFECO en el backend...');

    const duracionTotalMs = duracionSegundosPrueba
      ? Math.max(1, duracionSegundosPrueba) * 1000
      : 30 * 60 * 1000; // 30 minutos exactos por defecto

    const etiquetaDuracion = duracionSegundosPrueba
      ? `${duracionSegundosPrueba} seg (prueba)`
      : '30 min';

    const tiempoInicio = Date.now();
    let intervaloContador: ReturnType<typeof setInterval> | undefined;
    let timeoutFin: ReturnType<typeof setTimeout> | undefined;
    let peticionTerminada = false;

    const limpiarTimers = () => {
      if (intervaloContador) clearInterval(intervaloContador);
      if (timeoutFin) clearTimeout(timeoutFin);
    };

    const formatearTiempo = (ms: number): string => {
      const totalSeg = Math.max(0, Math.ceil(ms / 1000));
      const min = Math.floor(totalSeg / 60);
      const seg = totalSeg % 60;
      return `${String(min).padStart(2, '0')}:${String(seg).padStart(2, '0')}`;
    };

    const setPasoActivo = (
      id: string,
      htmlTexto: string,
      colorTexto: string = '#f8fafc',
      badgeHtml?: string,
      opacidad: string = '1'
    ) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.style.opacity = opacidad;
      el.classList.add('selia-log-enter');
      el.innerHTML = `
        <span style="color: ${colorTexto}; display: flex; align-items: center; gap: 8px;">
          ${htmlTexto}
        </span>
        ${badgeHtml ?? ''}
      `;
    };

    const actualizarEtapas = (porcentaje: number) => {
      if (peticionTerminada) return;

      const stepBadge = document.getElementById('selia-step-badge');
      const activeTask = document.getElementById('selia-active-task');

      if (porcentaje < 25) {
        if (stepBadge) stepBadge.textContent = 'ETAPA 1 / 4';
        if (activeTask) activeTask.textContent = 'Conectando con Google Drive & Base_PROFECO.ipynb...';
      } else if (porcentaje < 55) {
        if (stepBadge) stepBadge.textContent = 'ETAPA 2 / 4';
        if (activeTask) activeTask.textContent = 'Consolidando carpetas y cruzando registros...';
        setPasoActivo(
          'log-step-1',
          `<span style="color:#38bdf8;">▸</span> <span>[01/04] Carpetas y base total procesadas</span>`,
          '#e2e8f0',
          `<span style="font-size:10px; padding:2px 7px; border-radius:999px; background:rgba(16,185,129,0.16); color:#34d399; border:1px solid rgba(16,185,129,0.35);">OK</span>`
        );
      } else if (porcentaje < 85) {
        if (stepBadge) stepBadge.textContent = 'ETAPA 3 / 4';
        if (activeTask) activeTask.textContent = 'Aplicando bloqueos, desbloqueos y listas negras...';
        setPasoActivo(
          'log-step-2',
          `<span style="color:#38bdf8;">▸</span> <span>[02/04] Filtros de listas negras y duplicados aplicados</span>`,
          '#e2e8f0',
          `<span style="font-size:10px; padding:2px 7px; border-radius:999px; background:rgba(16,185,129,0.16); color:#34d399; border:1px solid rgba(16,185,129,0.35);">OK</span>`
        );
      } else {
        if (stepBadge) stepBadge.textContent = 'ETAPA 4 / 4';
        if (activeTask) activeTask.textContent = 'Sincronizando 00_Historico_PROFECO.csv en Drive...';
        setPasoActivo(
          'log-step-3',
          `<span style="color:#fbbf24;">⟳</span> <span>[03/04] Escribiendo histórico general y nuevos PROFECO</span>`,
          '#fde68a',
          `<span style="font-size:10px; padding:2px 7px; border-radius:999px; background:rgba(251,191,36,0.16); color:#fbbf24; border:1px solid rgba(251,191,36,0.35);">SYNC</span>`
        );
      }
    };

    const mostrarExitoFinal = () => {
      peticionTerminada = true;
      limpiarTimers();

      const countdownEl = document.getElementById('selia-countdown');
      const progressTextEl = document.getElementById('selia-progress-text');
      const progressBarEl = document.getElementById('selia-progress-bar') as HTMLElement | null;
      const stepBadge = document.getElementById('selia-step-badge');
      const subtitle = document.getElementById('selia-subtitle');
      const estadoFooter = document.getElementById('estado-footer');

      if (countdownEl) countdownEl.textContent = '00:00';
      if (progressTextEl) progressTextEl.textContent = '100%';
      if (progressBarEl) progressBarEl.style.width = '100%';
      if (stepBadge) {
        stepBadge.textContent = 'COMPLETADO';
        stepBadge.style.background = '#ecfdf5';
        stepBadge.style.color = '#059669';
        stepBadge.style.borderColor = '#a7f3d0';
      }

      setPasoActivo(
        'log-step-1',
        `<span style="color:#34d399;">✔</span> <span>[01/04] Carpetas y base total procesadas</span>`,
        '#e2e8f0',
        `<span style="font-size:10px; padding:2px 7px; border-radius:999px; background:rgba(16,185,129,0.16); color:#34d399; border:1px solid rgba(16,185,129,0.35);">OK</span>`
      );
      setPasoActivo(
        'log-step-2',
        `<span style="color:#34d399;">✔</span> <span>[02/04] Filtros de listas negras y duplicados aplicados</span>`,
        '#e2e8f0',
        `<span style="font-size:10px; padding:2px 7px; border-radius:999px; background:rgba(16,185,129,0.16); color:#34d399; border:1px solid rgba(16,185,129,0.35);">OK</span>`
      );
      setPasoActivo(
        'log-step-3',
        `<span style="color:#34d399;">✔</span> <span>[03/04] Histórico sincronizado en Google Drive 🎉</span>`,
        '#6ee7b7',
        `<span style="font-size:10px; padding:2px 7px; border-radius:999px; background:rgba(16,185,129,0.2); color:#34d399; border:1px solid rgba(16,185,129,0.4);">LISTO</span>`
      );

      if (subtitle) {
        subtitle.innerHTML = '¡Procesamiento de PROFECO completado con éxito!';
      }

      // 1. Recargar automáticamente los duplicados/historial si aplica
      if (typeof (this as any).cargarDuplicados === 'function') {
        (this as any).cargarDuplicados();
      }

      // 2. ¡Llamar a los totales de PROFECO para refrescar las tarjetas de inmediato!
      if (typeof (this as any).obtenerTotales === 'function') {
        (this as any).obtenerTotales();
      } else if (typeof (this as any).obtenerTotalNuevosPROFECO === 'function') {
        (this as any).obtenerTotalNuevosPROFECO();
      }

      if (estadoFooter) {
        estadoFooter.style.background = '#ecfdf5';
        estadoFooter.style.borderColor = '#a7f3d0';
        estadoFooter.style.color = '#065f46';
        estadoFooter.innerHTML = `
          <div class="selia-log-enter" style="display: flex; align-items: center; justify-content: space-between; width: 100%; gap: 12px;">
            <span style="display: flex; align-items: center; gap: 8px; font-weight: 600;">
              <i class="fa-solid fa-circle-check" style="color: #10b981; font-size: 16px;"></i>
              <strong>¡Proceso completado correctamente!</strong>
            </span>
            <button id="btn-cerrar-match" type="button" style="background: linear-gradient(135deg, #be0f34, #9f1239); color: #ffffff; border: none; padding: 7px 18px; border-radius: 9px; font-size: 12.5px; font-weight: 600; cursor: pointer; box-shadow: 0 4px 10px -2px rgba(190, 15, 52, 0.45);">
              Aceptar
            </button>
          </div>
        `;

        setTimeout(() => {
          const btnCerrar = document.getElementById('btn-cerrar-match');
          if (btnCerrar) {
            btnCerrar.onclick = () => Swal.close();
          }
        }, 40);
      }

      this.loading = false;
    };

    const mostrarErrorFinal = (err: any) => {
      peticionTerminada = true;
      limpiarTimers();

      console.error('[MATCH ERROR]', err);
      if (typeof (this as any).manejarErrorUI === 'function') {
        (this as any).manejarErrorUI('Error al procesar la respuesta del servidor');
      }

      setPasoActivo(
        'log-step-3',
        `<span style="color:#f87171;">✖</span> <span>[ERROR] Falló la ejecución del pipeline PROFECO</span>`,
        '#fca5a5',
        `<span style="font-size:10px; padding:2px 7px; border-radius:999px; background:rgba(248,113,113,0.18); color:#f87171; border:1px solid rgba(248,113,113,0.35);">ERR</span>`
      );

      const estadoFooter = document.getElementById('estado-footer');
      if (estadoFooter) {
        estadoFooter.style.background = '#fef2f2';
        estadoFooter.style.borderColor = '#fecaca';
        estadoFooter.style.color = '#991b1b';
        estadoFooter.innerHTML = `
          <span style="display: flex; align-items: center; gap: 8px;">
            <i class="fa-solid fa-triangle-exclamation" style="color: #dc2626;"></i>
            <strong>Error en la ejecución del pipeline</strong>
          </span>
        `;
      }

      setTimeout(() => Swal.close(), 2500);
      this.loading = false;
    };

    Swal.fire({
      padding: '0',
      background: '#ffffff',
      showConfirmButton: false,
      allowOutsideClick: false,
      width: '620px',
      customClass: {
        popup: 'selia-pro-modal'
      },
      html: `
        <style>
          .selia-pro-modal {
            border-radius: 20px !important;
            overflow: hidden !important;
            box-shadow: 0 25px 60px -12px rgba(15, 23, 42, 0.28), 0 0 0 1px rgba(148, 163, 184, 0.18) !important;
          }
          @keyframes seliaLogEnter {
            from { opacity: 0; transform: translateY(5px); }
            to { opacity: 1; transform: translateY(0); }
          }
          @keyframes seliaPulse {
            0%, 100% { transform: scale(1); opacity: 1; }
            50% { transform: scale(1.25); opacity: 0.65; }
          }
          @keyframes seliaBlink {
            0%, 49% { opacity: 1; }
            50%, 100% { opacity: 0; }
          }
          .selia-log-enter {
            animation: seliaLogEnter 0.32s cubic-bezier(0.16, 1, 0.3, 1) forwards;
          }
          .selia-live-dot {
            width: 9px;
            height: 9px;
            border-radius: 50%;
            background: #10b981;
            box-shadow: 0 0 0 4px rgba(16, 185, 129, 0.2);
            animation: seliaPulse 1.6s infinite;
          }
          .selia-cursor {
            display: inline-block;
            width: 7px;
            height: 13px;
            background: #38bdf8;
            margin-left: 4px;
            vertical-align: middle;
            animation: seliaBlink 1s infinite;
          }
          .selia-progress-fill {
            height: 100%;
            width: 0%;
            border-radius: 999px;
            background: linear-gradient(90deg, #be0f34 0%, #e11d48 45%, #0284c7 100%);
            transition: width 0.25s ease;
          }
          .selia-log-row {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 7px 10px;
            border-radius: 8px;
            background: rgba(30, 41, 59, 0.55);
            border: 1px solid rgba(51, 65, 85, 0.65);
            font-size: 12px;
          }
        </style>

        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; text-align: left;">
          <div style="height: 5px; width: 100%; background: linear-gradient(90deg, #be0f34, #e11d48, #0ea5e9);"></div>

          <div style="padding: 22px 24px 20px;">
            <div style="display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; margin-bottom: 14px;">
              <div style="display: flex; align-items: center; gap: 12px;">
                <div style="width: 42px; height: 42px; border-radius: 12px; background: linear-gradient(135deg, #be0f34, #881337); color: #fff; display: flex; align-items: center; justify-content: center; font-size: 18px; box-shadow: 0 8px 16px -4px rgba(190, 15, 52, 0.4);">
                  <i class="fa-solid fa-microchip"></i>
                </div>
                <div>
                  <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                    <h3 style="margin: 0; font-size: 17px; font-weight: 700; color: #0f172a; letter-spacing: -0.01em;">
                      Agente SELIA AI &bull; Procesamiento PROFECO
                    </h3>
                    <span id="selia-step-badge" style="font-size: 10px; font-weight: 700; letter-spacing: 0.05em; padding: 2px 8px; border-radius: 999px; background: #fff1f2; color: #be0f34; border: 1px solid #fecdd3;">
                      ETAPA 1 / 4
                    </span>
                  </div>
                  <p id="selia-subtitle" style="margin: 3px 0 0; font-size: 12.5px; color: #64748b;">
                    Consolidando bases de datos y aislando nuevos registros...
                  </p>
                </div>
              </div>

              <div style="display: flex; align-items: center; gap: 6px; background: #f0fdf4; border: 1px solid #bbf7d0; color: #15803d; padding: 5px 10px; border-radius: 999px; font-size: 11px; font-weight: 600; white-space: nowrap;">
                <span class="selia-live-dot"></span>
                <span>EN CURSO</span>
              </div>
            </div>

            <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-bottom: 14px;">
              <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 9px 12px;">
                <div style="font-size: 10.5px; text-transform: uppercase; letter-spacing: 0.04em; color: #64748b; font-weight: 600;">Duración</div>
                <div style="font-size: 14px; font-weight: 700; color: #0f172a; margin-top: 2px;">${etiquetaDuracion}</div>
              </div>

              <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 9px 12px;">
                <div style="font-size: 10.5px; text-transform: uppercase; letter-spacing: 0.04em; color: #64748b; font-weight: 600;">Restante</div>
                <div id="selia-countdown" style="font-size: 14px; font-weight: 700; color: #be0f34; font-variant-numeric: tabular-nums; margin-top: 2px;">
                  ${formatearTiempo(duracionTotalMs)}
                </div>
              </div>

              <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 9px 12px;">
                <div style="font-size: 10.5px; text-transform: uppercase; letter-spacing: 0.04em; color: #64748b; font-weight: 600;">Progreso</div>
                <div id="selia-progress-text" style="font-size: 14px; font-weight: 700; color: #0284c7; font-variant-numeric: tabular-nums; margin-top: 2px;">
                  0%
                </div>
              </div>
            </div>

            <div style="width: 100%; height: 9px; background: #e2e8f0; border-radius: 999px; overflow: hidden; margin-bottom: 14px;">
              <div id="selia-progress-bar" class="selia-progress-fill"></div>
            </div>

            <div style="background: #0b1120; border: 1px solid #1e293b; border-radius: 14px; overflow: hidden; margin-bottom: 14px; box-shadow: inset 0 2px 10px rgba(0,0,0,0.45);">
              <div style="display: flex; align-items: center; justify-content: space-between; padding: 8px 12px; background: #111827; border-bottom: 1px solid #1e293b; font-size: 11px; color: #94a3b8; font-family: ui-monospace, SFMono-Regular, Menlo, monospace;">
                <div style="display: flex; align-items: center; gap: 6px;">
                  <span style="width: 9px; height: 9px; border-radius: 50%; background: #ef4444; display: inline-block;"></span>
                  <span style="width: 9px; height: 9px; border-radius: 50%; background: #f59e0b; display: inline-block;"></span>
                  <span style="width: 9px; height: 9px; border-radius: 50%; background: #10b981; display: inline-block;"></span>
                  <span style="margin-left: 6px; color: #cbd5e1;">selia-pipeline.log</span>
                </div>
                <span style="color: #38bdf8;">UTF-8 &bull; LIVE</span>
              </div>

              <div style="padding: 11px; display: flex; flex-direction: column; gap: 7px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace;">
                <div id="log-step-0" class="selia-log-row selia-log-enter">
                  <span style="color: #38bdf8; display: flex; align-items: center; gap: 8px;">
                    <span>▸</span>
                    <span>[INIT] Ejecutando pipeline en el servidor (${etiquetaDuracion})</span>
                  </span>
                  <span style="font-size: 10px; padding: 2px 7px; border-radius: 999px; background: rgba(56,189,248,0.15); color: #38bdf8; border: 1px solid rgba(56,189,248,0.35);">RUN</span>
                </div>

                <div id="log-step-1" class="selia-log-row" style="opacity: 0.65;">
                  <span style="color: #94a3b8; display: flex; align-items: center; gap: 8px;">
                    <span>•</span>
                    <span>[PASO 1 & 2] Localizando carpetas y archivos en Google Drive</span>
                  </span>
                  <span style="font-size: 10px; padding: 2px 7px; border-radius: 999px; background: rgba(148,163,184,0.12); color: #94a3b8;">PEND</span>
                </div>

                <div id="log-step-2" class="selia-log-row" style="opacity: 0.65;">
                  <span style="color: #94a3b8; display: flex; align-items: center; gap: 8px;">
                    <span>•</span>
                    <span>[PASO 3 & 4] Aplicando bloqueos, desbloqueos y listas negras</span>
                  </span>
                  <span style="font-size: 10px; padding: 2px 7px; border-radius: 999px; background: rgba(148,163,184,0.12); color: #94a3b8;">PEND</span>
                </div>

                <div id="log-step-3" class="selia-log-row" style="opacity: 0.65;">
                  <span style="color: #94a3b8; display: flex; align-items: center; gap: 8px;">
                    <span>•</span>
                    <span>[PASO 5] Actualizando 00_Historico_PROFECO.csv</span>
                  </span>
                  <span style="font-size: 10px; padding: 2px 7px; border-radius: 999px; background: rgba(148,163,184,0.12); color: #94a3b8;">PEND</span>
                </div>
              </div>
            </div>

            <div id="estado-footer" style="background: #f8fafc; border: 1px solid #e2e8f0; color: #1e293b; padding: 11px 14px; border-radius: 12px; font-size: 12.5px; font-weight: 500; display: flex; align-items: center; justify-content: space-between; gap: 10px;">
              <div style="display: flex; align-items: center; gap: 9px; min-width: 0;">
                <i class="fa-solid fa-circle-notch fa-spin" style="color: #be0f34; font-size: 15px; flex-shrink: 0;"></i>
                <span id="selia-active-task" style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: #334155;">
                  Ejecutando pipeline y sincronizando Drive...
                </span>
              </div>
              <span style="font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px; color: #64748b; flex-shrink: 0;">
                <span class="selia-cursor"></span>
              </span>
            </div>
          </div>
        </div>
      `,
      didOpen: () => {
        intervaloContador = setInterval(() => {
          if (peticionTerminada) return;
          const transcurrido = Date.now() - tiempoInicio;
          const restante = Math.max(0, duracionTotalMs - transcurrido);
          const porcentaje = Math.min(100, Math.round((transcurrido / duracionTotalMs) * 100));

          const countdownEl = document.getElementById('selia-countdown');
          const progressTextEl = document.getElementById('selia-progress-text');
          const progressBarEl = document.getElementById('selia-progress-bar') as HTMLElement | null;

          if (countdownEl) countdownEl.textContent = formatearTiempo(restante);
          if (progressTextEl) progressTextEl.textContent = `${porcentaje}%`;
          if (progressBarEl) progressBarEl.style.width = `${porcentaje}%`;

          actualizarEtapas(porcentaje);
        }, 250);

        timeoutFin = setTimeout(() => {
          if (!peticionTerminada) {
            mostrarExitoFinal();
          }
        }, duracionTotalMs);
      },
      willClose: () => {
        limpiarTimers();
        this.loading = false;
      }
    });

    // Petición al endpoint del backend que invoca procesar_profeco.py
    this.http.post(
      'https://agente-selia-backend-production.up.railway.app/api/profeco/ejecutar-script',
      {},
      { responseType: 'text' }
    ).subscribe({
      next: (resp) => {
        console.log('[MATCH] Ejecución completada con éxito:', resp);
        mostrarExitoFinal();
      },
      error: (err) => {
        mostrarErrorFinal(err);
      }
    });
  }

  private manejarErrorUI(mensaje: string): void {
    const estadoFooter = document.getElementById('estado-footer');
    const subtitle = document.getElementById('selia-subtitle');

    if (subtitle) {
      subtitle.innerHTML = 'Error de ejecución';
    }

    if (estadoFooter) {
      estadoFooter.style.backgroundColor = '#fef2f2';
      estadoFooter.style.borderColor = '#fecaca';
      estadoFooter.style.color = '#991b1b';
      estadoFooter.innerHTML = `
        <div style="display: flex; align-items: center; justify-content: space-between; width: 100%;">
          <span><i class="fa-solid fa-triangle-exclamation"></i> ${mensaje}</span>
          <button id="btn-cerrar-error-match" style="background: #374151; color: white; border: none; padding: 6px 14px; border-radius: 8px; font-size: 13px; font-weight: 600; cursor: pointer;">
            Cerrar
          </button>
        </div>
      `;

      setTimeout(() => {
        const btnError = document.getElementById('btn-cerrar-error-match');
        if (btnError) {
          btnError.onclick = () => Swal.close();
        }
      }, 50);
    }
  }

 descargarZipLimpios(): void {
    console.log('[ZIP LIMPIOS] Solicitando descarga de histórico ZIP...');
   // const url = 'http://localhost:8082/api/profeco/descargar-limpios-zip';

    const url = 'https://agente-selia-backend-production.up.railway.app/api/profeco/descargar-limpios-zip';
    this.http.get(url, { responseType: 'blob' }).subscribe({
      next: (blob) => {
        const downloadUrl = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = downloadUrl;
        link.download = '00_Historico_PROFECO.zip';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(downloadUrl);
      },
      error: (err) => {
        console.error('[ZIP LIMPIOS ERROR]', err);
        Swal.fire({
          icon: 'error',
          title: 'Error de descarga',
          text: 'No se pudo descargar el histórico sincronizado desde Google Drive.'
        });
      }
    });
  }

  descargarUltimoDeJava(): void {
    console.log('[JAVA ÚLTIMO] Solicitando descarga del último archivo procesado...');
    //const url = 'http://localhost:8082/api/profeco/ultimo';
    const url = 'https://agente-selia-backend-production.up.railway.app/api/profeco/ultimo';
    this.http.get(url, { responseType: 'blob' }).subscribe({
      next: (blob) => {
        const downloadUrl = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = downloadUrl;
        link.download = 'reporte_profeco_ultimo.csv';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(downloadUrl);
      },
      error: (err) => {
        console.error('[JAVA ÚLTIMO ERROR]', err);
        Swal.fire({
          icon: 'error',
          title: 'Sin archivo',
          text: 'No se encontró un archivo reciente disponible en el servidor.'
        });
      }
    });
  }

  get listaDuplicadosFiltrados() {
    return this.listaDuplicados.filter(item => 
      item.telefono && item.telefono.includes(this.busquedaTelefono)
    );
  }

  cargarDuplicados(): void {
    //const url = 'http://localhost:8082/api/profeco/detalle-duplicados';
     const url = 'https://agente-selia-backend-production.up.railway.app/api/profeco/detalle-duplicados';
    this.http.get<any[]>(url).subscribe({
      next: (data) => {
        this.listaDuplicados = data || [];
      },
      error: (err) => console.error('[DUPLICADOS ERROR]', err)
    });
  }

  get listaDuplicadosPaginados() {
    const inicio = (this.paginaActual - 1) * this.registrosPorPagina;
    const fin = inicio + this.registrosPorPagina;
    return this.listaDuplicadosFiltrados.slice(inicio, fin);
  }

  get totalPaginas(): number {
    return Math.ceil(this.listaDuplicadosFiltrados.length / this.registrosPorPagina) || 1;
  }

  cambiarPagina(pagina: number): void {
    if (pagina >= 1 && pagina <= this.totalPaginas) {
      this.paginaActual = pagina;
    }
  }

  obtenerPaginasVisibles(): number[] {
    const total = this.totalPaginas;
    const actual = this.paginaActual;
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

  logout(): void {
    localStorage.removeItem('token');
    localStorage.removeItem('usuario');
    sessionStorage.clear();
    this.router.navigate(['/login']);
  }

onSpotlightMove(event: MouseEvent): void {
  const target = event.currentTarget as HTMLElement | null;
  if (!target) return;
  const rect = target.getBoundingClientRect();
  const x = ((event.clientX - rect.left) / rect.width) * 100;
  const y = ((event.clientY - rect.top) / rect.height) * 100;
  target.style.setProperty('--mx', `${x.toFixed(1)}%`);
  target.style.setProperty('--my', `${y.toFixed(1)}%`);
}
}