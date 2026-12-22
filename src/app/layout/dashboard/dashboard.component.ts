import { Component, OnInit, AfterViewInit, OnDestroy, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { HttpClient, HttpClientModule } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { Chart, registerables } from 'chart.js';

Chart.register(...registerables);

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    HttpClientModule,
    FormsModule
  ],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css']
})
export class DashboardComponent implements OnInit, AfterViewInit, OnDestroy {

  @ViewChild('lineChartCanvas') lineChartCanvas!: ElementRef<HTMLCanvasElement>;
  @ViewChild('doughnutChartCanvas') doughnutChartCanvas!: ElementRef<HTMLCanvasElement>;
  @ViewChild('barChartCanvas') barChartCanvas!: ElementRef<HTMLCanvasElement>;

  currentTab: string = 'tab-home';
  searchTerm: string = '';
  menuOpen: boolean = false;

  totalSolicitudes: number = 0;
  totalBloqueos: number = 0;
  totalDesbloqueos: number = 0;

  totalNuevosPROFECO: number = 0;
  totalConRepetidos: number = 0;
  totalUnicos: number = 0;
  repetidos: number = 0;

  historial: any[] = [];
  historialFiltrado: any[] = [];

  private lineChart?: Chart;
  private doughnutChart?: Chart;
  private barChart?: Chart;

  constructor(
    private http: HttpClient,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.obtenerBloqueos();
    this.obtenerDesbloqueos();
    this.cargarHistorial();
    this.obtenerTotalNuevosPROFECO();
  }

  ngAfterViewInit(): void {
    this.initCharts();
    this.actualizarGraficas();
  }

  ngOnDestroy(): void {
    this.lineChart?.destroy();
    this.doughnutChart?.destroy();
    this.barChart?.destroy();
  }

  toggleMenu() {
    this.menuOpen = !this.menuOpen;
  }

  obtenerTotalNuevosPROFECO(): void {
    console.log('[PROFECO] 🚀 Iniciando consulta al endpoint /api/profeco/nuevos-total...');

    this.http.get<any>('https://agente-selia-backend-production.up.railway.app/api/profeco/nuevos-total').subscribe({
      next: (resp) => {
        console.log('[PROFECO] ✅ Respuesta recibida exitosamente del servidor:', resp);

        if (resp) {
          this.totalNuevosPROFECO = resp.totalNuevos ?? 0;
          this.totalUnicos = resp.totalUnicos ?? 0;
          this.totalConRepetidos = resp.totalHistorico ?? 0;
          this.repetidos = Math.max(0, this.totalConRepetidos - this.totalUnicos);

          console.table({
            'Nuevos PROFECO': this.totalNuevosPROFECO,
            'Total Únicos': this.totalUnicos,
            'Total Histórico': this.totalConRepetidos
          });

          this.actualizarGraficas();
        } else {
          console.warn('[PROFECO] ⚠️ La respuesta del servidor llegó vacía o nula.');
        }
      },
      error: (err) => {
        console.error('[PROFECO] ❌ Error crítico al consultar /api/profeco/nuevos-total:', err);
        console.warn('Detalles del error:', err.message || err);
      }
    });
  }

  obtenerDesbloqueos() {
    // Cambia a Railway si estás en producción:
    // this.http.get<any[]>('https://agente-selia-backend-production.up.railway.app/api/desbloqueo/listar')
    this.http.get<any[]>('http://localhost:8082/api/desbloqueo/listar').subscribe({
      next: (resp) => {
        this.totalDesbloqueos = resp.length;
        this.calcularTotal();
        this.actualizarGraficas();
      },
      error: (err) => console.error('Error al listar desbloqueos:', err)
    });
  }

  obtenerBloqueos() {
    // Cambia a Railway si estás en producción:
    // this.http.get<any[]>('https://agente-selia-backend-production.up.railway.app/api/bloqueo/listar')
    this.http.get<any[]>('http://localhost:8082/api/bloqueo/listar').subscribe({
      next: (resp) => {
        this.totalBloqueos = resp.length;
        this.calcularTotal();
        this.actualizarGraficas();
      },
      error: (err) => console.error('Error al listar bloqueos:', err)
    });
  }

  cargarHistorial(): void {
    this.http.get<any[]>('https://agente-selia-backend-production.up.railway.app/api/bloqueo/listar').subscribe({
      next: (bloqueos) => {
        bloqueos.forEach(x => { x.tipo = 'BLOQUEO'; });

        this.http.get<any[]>('https://agente-selia-backend-production.up.railway.app/api/desbloqueo/listar').subscribe({
          next: (desbloqueos) => {
            desbloqueos.forEach(x => { x.tipo = 'DESBLOQUEO'; });

            this.historial = [...bloqueos, ...desbloqueos];
            this.historial.sort((a, b) =>
              new Date(b.fechaSolicitud).getTime() -
              new Date(a.fechaSolicitud).getTime()
            );
            this.historialFiltrado = [...this.historial];

            // Actualiza la gráfica de líneas con las fechas reales del historial
            this.actualizarGraficaLineasDesdeHistorial();
          },
          error: (err) => console.error('Error al cargar desbloqueos:', err)
        });
      },
      error: (err) => console.error('Error al cargar bloqueos:', err)
    });
  }

  calcularTotal() {
    this.totalSolicitudes = this.totalBloqueos + this.totalDesbloqueos;
  }

  // =========================================================
  // INICIALIZACIÓN Y ACTUALIZACIÓN DE GRÁFICAS
  // =========================================================
  private initCharts(): void {
    if (!this.lineChartCanvas || !this.doughnutChartCanvas || !this.barChartCanvas) return;

    // 1. Gráfica de Líneas (Evolución diaria/mensual de Bloqueos vs Desbloqueos)
    this.lineChart = new Chart(this.lineChartCanvas.nativeElement, {
      type: 'line',
      data: {
        labels: ['Sin datos'],
        datasets: [
          {
            label: 'Bloqueos Activos',
            data: [0],
            borderColor: '#ef4444',
            backgroundColor: 'rgba(239, 68, 68, 0.14)',
            fill: true,
            tension: 0.35,
            pointRadius: 4
          },
          {
            label: 'Desbloqueos',
            data: [0],
            borderColor: '#10b981',
            backgroundColor: 'rgba(16, 185, 129, 0.14)',
            fill: true,
            tension: 0.35,
            pointRadius: 4
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { position: 'top' }
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: { precision: 0 }
          }
        }
      }
    });

    // 2. Gráfica de Dona (Proporción de las 3 tarjetas)
    this.doughnutChart = new Chart(this.doughnutChartCanvas.nativeElement, {
      type: 'doughnut',
      data: {
        labels: ['Bloqueos Activos', 'Desbloqueos', 'Nuevos PROFECO'],
        datasets: [{
          data: [this.totalBloqueos, this.totalDesbloqueos, this.totalNuevosPROFECO],
          backgroundColor: ['#ef4444', '#10b981', '#3b82f6'],
          borderWidth: 2,
          borderColor: '#ffffff'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '65%',
        plugins: {
          legend: { position: 'bottom' }
        }
      }
    });

    // 3. Gráfica de Barras (Comparativa: Bloqueos, Desbloqueos, Nuevos PROFECO y Únicos)
    this.barChart = new Chart(this.barChartCanvas.nativeElement, {
      type: 'bar',
      data: {
        labels: ['Bloqueos', 'Desbloqueos', 'Nuevos PROFECO', 'Únicos PROFECO'],
        datasets: [{
          label: 'Registros',
          data: [
            this.totalBloqueos,
            this.totalDesbloqueos,
            this.totalNuevosPROFECO,
            this.totalUnicos
          ],
          backgroundColor: [
            'rgba(239, 68, 68, 0.85)',
            'rgba(16, 185, 129, 0.85)',
            'rgba(59, 130, 246, 0.85)',
            'rgba(99, 102, 241, 0.85)'
          ],
          borderRadius: 8
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false }
        },
        scales: {
          y: { beginAtZero: true }
        }
      }
    });
  }

  private actualizarGraficas(): void {
    if (this.doughnutChart) {
      this.doughnutChart.data.datasets[0].data = [
        this.totalBloqueos,
        this.totalDesbloqueos,
        this.totalNuevosPROFECO
      ];
      this.doughnutChart.update();
    }

    if (this.barChart) {
      this.barChart.data.datasets[0].data = [
        this.totalBloqueos,
        this.totalDesbloqueos,
        this.totalNuevosPROFECO,
        this.totalUnicos
      ];
      this.barChart.update();
    }
  }

  private actualizarGraficaLineasDesdeHistorial(): void {
    if (!this.lineChart || this.historial.length === 0) return;

    // Agrupa por fecha (DD/MM/YYYY) ordenada cronológicamente
    const conteoPorFecha = new Map<string, { bloqueos: number; desbloqueos: number }>();

    const ordenadoAsc = [...this.historial].sort(
      (a, b) => new Date(a.fechaSolicitud).getTime() - new Date(b.fechaSolicitud).getTime()
    );

    for (const item of ordenadoAsc) {
      const fechaKey = item.fechaSolicitud
        ? new Date(item.fechaSolicitud).toLocaleDateString('es-MX', { day: '2-digit', month: '2-digit' })
        : 'S/F';

      if (!conteoPorFecha.has(fechaKey)) {
        conteoPorFecha.set(fechaKey, { bloqueos: 0, desbloqueos: 0 });
      }
      const grupo = conteoPorFecha.get(fechaKey)!;
      if (item.tipo === 'BLOQUEO') grupo.bloqueos++;
      if (item.tipo === 'DESBLOQUEO') grupo.desbloqueos++;
    }

    // Toma las últimas 10 fechas con actividad
    const entradas = Array.from(conteoPorFecha.entries()).slice(-10);

    this.lineChart.data.labels = entradas.map(([fecha]) => fecha);
    this.lineChart.data.datasets[0].data = entradas.map(([, val]) => val.bloqueos);
    this.lineChart.data.datasets[1].data = entradas.map(([, val]) => val.desbloqueos);
    this.lineChart.update();
  }

  filterTable(): void {
    const termino = this.searchTerm.trim().toLowerCase();
    if (!termino) {
      this.historialFiltrado = [...this.historial];
      return;
    }

    this.historialFiltrado = this.historial.filter(item => {
      const numero = String(item.numero ?? '').toLowerCase();
      const solicitante = String(item.solicitante ?? '').toLowerCase();
      const motivo = String(item.motivo ?? '').toLowerCase();
      const tipo = String(item.tipo ?? '').toLowerCase();
      const fecha = item.fechaSolicitud
        ? new Date(item.fechaSolicitud).toLocaleDateString('es-MX').toLowerCase()
        : '';

      return (
        numero.includes(termino) ||
        solicitante.includes(termino) ||
        motivo.includes(termino) ||
        tipo.includes(termino) ||
        fecha.includes(termino)
      );
    });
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