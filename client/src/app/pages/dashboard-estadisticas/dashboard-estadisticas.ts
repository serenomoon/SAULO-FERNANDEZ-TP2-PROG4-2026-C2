import {
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  ViewChild,
  inject,
  signal,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { Chart, registerables } from 'chart.js';
import {
  EstadisticaComentariosPublicacion,
  EstadisticaComentariosTiempo,
  EstadisticaPublicacionesUsuario,
  EstadisticasService,
} from '../../services/estadisticas.service';
import { ModalService } from '../../services/modal.service';
import { TruncarTextoPipe } from '../../pipes/truncar-texto.pipe';

Chart.register(...registerables);

@Component({
  selector: 'app-dashboard-estadisticas',
  standalone: true,
  imports: [ReactiveFormsModule, TruncarTextoPipe],
  templateUrl: './dashboard-estadisticas.html',
  styleUrl: './dashboard-estadisticas.scss',
})
export class DashboardEstadisticasComponent implements OnInit, OnDestroy {
  private readonly fb = inject(FormBuilder);
  private readonly estadisticasService = inject(EstadisticasService);
  private readonly modalService = inject(ModalService);

  @ViewChild('canvasPublicacionesUsuario')
  canvasPublicacionesUsuario?: ElementRef<HTMLCanvasElement>;

  @ViewChild('canvasComentariosTiempo')
  canvasComentariosTiempo?: ElementRef<HTMLCanvasElement>;

  @ViewChild('canvasComentariosPublicacion')
  canvasComentariosPublicacion?: ElementRef<HTMLCanvasElement>;

  private chartPublicaciones: Chart | null = null;
  private chartComentariosTiempo: Chart | null = null;
  private chartComentariosPublicacion: Chart | null = null;

  readonly cargando = signal(false);
  readonly datosPublicaciones = signal<EstadisticaPublicacionesUsuario | null>(
    null,
  );
  readonly datosComentariosTiempo = signal<EstadisticaComentariosTiempo | null>(
    null,
  );
  readonly datosComentariosPublicacion =
    signal<EstadisticaComentariosPublicacion | null>(null);

  readonly formularioRango = this.fb.nonNullable.group({
    desde: [this.obtenerFechaHaceDias(30), [Validators.required]],
    hasta: [this.obtenerFechaHoy(), [Validators.required]],
  });

  ngOnInit(): void {
    this.cargarEstadisticas();
  }

  ngOnDestroy(): void {
    this.destruirGraficos();
  }

  cargarEstadisticas(): void {
    if (this.formularioRango.invalid) {
      return;
    }

    const { desde, hasta } = this.formularioRango.getRawValue();
    if (desde > hasta) {
      this.modalService.mostrar(
        'Rango inválido',
        'La fecha "Desde" no puede ser posterior a la fecha "Hasta".',
        'error',
      );
      return;
    }

    this.cargando.set(true);
    forkJoin({
      pubUsuario: this.estadisticasService.publicacionesPorUsuario(
        desde,
        hasta,
      ),
      comTiempo: this.estadisticasService.comentariosPorTiempo(desde, hasta),
      comPublicacion: this.estadisticasService.comentariosPorPublicacion(
        desde,
        hasta,
      ),
    }).subscribe({
      next: ({ pubUsuario, comTiempo, comPublicacion }) => {
        this.datosPublicaciones.set(pubUsuario);
        this.datosComentariosTiempo.set(comTiempo);
        this.datosComentariosPublicacion.set(comPublicacion);
        this.cargando.set(false);
        setTimeout(() => {
          this.renderizarGraficos(pubUsuario, comTiempo, comPublicacion);
        }, 0);
      },
      error: (err) => {
        this.cargando.set(false);
        const msg =
          err.error?.message || 'No se pudieron cargar las estadísticas.';
        this.modalService.mostrar('Error', msg, 'error');
      },
    });
  }

  private renderizarGraficos(
    pubUsuario: EstadisticaPublicacionesUsuario,
    comTiempo: EstadisticaComentariosTiempo,
    comPublicacion: EstadisticaComentariosPublicacion,
  ): void {
    this.destruirGraficos();

    const ctxPub = this.canvasPublicacionesUsuario?.nativeElement;
    if (ctxPub && pubUsuario.datos.length > 0) {
      this.chartPublicaciones = new Chart(ctxPub, {
        type: 'bar',
        data: {
          labels: pubUsuario.datos.map((d) => `@${d.nombreUsuario}`),
          datasets: [
            {
              label: 'Publicaciones',
              data: pubUsuario.datos.map((d) => d.cantidad),
              backgroundColor: 'rgba(56, 189, 248, 0.72)',
              borderColor: '#38bdf8',
              borderWidth: 1.5,
              borderRadius: 6,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { labels: { color: '#e2e8f0' } },
          },
          scales: {
            x: { ticks: { color: '#94a3b8' }, grid: { color: '#2d3854' } },
            y: {
              beginAtZero: true,
              ticks: { stepSize: 1, color: '#94a3b8' },
              grid: { color: '#2d3854' },
            },
          },
        },
      });
    }

    const ctxTiempo = this.canvasComentariosTiempo?.nativeElement;
    if (ctxTiempo && comTiempo.datos.length > 0) {
      this.chartComentariosTiempo = new Chart(ctxTiempo, {
        type: 'line',
        data: {
          labels: comTiempo.datos.map((d) => d.fecha),
          datasets: [
            {
              label: 'Comentarios por día',
              data: comTiempo.datos.map((d) => d.cantidad),
              borderColor: '#d4af37',
              backgroundColor: 'rgba(212, 175, 55, 0.2)',
              fill: true,
              tension: 0.3,
              pointBackgroundColor: '#f59e0b',
              pointRadius: 4,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { labels: { color: '#e2e8f0' } },
          },
          scales: {
            x: { ticks: { color: '#94a3b8' }, grid: { color: '#2d3854' } },
            y: {
              beginAtZero: true,
              ticks: { stepSize: 1, color: '#94a3b8' },
              grid: { color: '#2d3854' },
            },
          },
        },
      });
    }

    const ctxComPub = this.canvasComentariosPublicacion?.nativeElement;
    if (ctxComPub && comPublicacion.datos.length > 0) {
      const paleta = [
        '#38bdf8',
        '#d4af37',
        '#10b981',
        '#818cf8',
        '#f472b6',
        '#fb923c',
        '#2dd4bf',
      ];
      this.chartComentariosPublicacion = new Chart(ctxComPub, {
        type: 'doughnut',
        data: {
          labels: comPublicacion.datos.map((d) =>
            d.titulo.length > 26 ? `${d.titulo.slice(0, 26)}...` : d.titulo,
          ),
          datasets: [
            {
              label: 'Comentarios',
              data: comPublicacion.datos.map((d) => d.cantidad),
              backgroundColor: comPublicacion.datos.map(
                (_, i) => paleta[i % paleta.length],
              ),
              borderColor: '#131826',
              borderWidth: 2,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              position: 'bottom',
              labels: { color: '#e2e8f0', padding: 14 },
            },
          },
        },
      });
    }
  }

  private destruirGraficos(): void {
    this.chartPublicaciones?.destroy();
    this.chartPublicaciones = null;
    this.chartComentariosTiempo?.destroy();
    this.chartComentariosTiempo = null;
    this.chartComentariosPublicacion?.destroy();
    this.chartComentariosPublicacion = null;
  }

  private obtenerFechaHoy(): string {
    return new Date().toISOString().slice(0, 10);
  }

  private obtenerFechaHaceDias(dias: number): string {
    const fecha = new Date(Date.now() - dias * 24 * 60 * 60 * 1000);
    return fecha.toISOString().slice(0, 10);
  }
}
