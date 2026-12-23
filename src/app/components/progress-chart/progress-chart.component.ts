import { Component, Input, ViewChild, ElementRef, OnChanges, OnDestroy, AfterViewInit, SimpleChanges, Inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import Chart from 'chart.js/auto';

@Component({
  selector: 'app-progress-chart',
  templateUrl: './progress-chart.component.html',
  styleUrls: ['./progress-chart.component.scss']
})
export class ProgressChartComponent implements OnChanges, AfterViewInit, OnDestroy {
  @Input() userHistory: any[] = [];
  @Input() username: string = '';

  @ViewChild('progressChart') progressChartRef!: ElementRef<HTMLCanvasElement>;

  selectedMetric: 'level' | 'distance_walked' | 'caught' | 'stop_visited' | 'total_xp' | 'stardust' = 'total_xp';
  chartInstance: Chart | null = null;
  private themeObserver: MutationObserver | null = null;

  constructor(@Inject(PLATFORM_ID) private platformId: Object) {}

  ngAfterViewInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    this.themeObserver = new MutationObserver(() => this.rebuildChart());
    this.themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme']
    });
  }

  ngOnDestroy(): void {
    this.themeObserver?.disconnect();
    this.chartInstance?.destroy();
  }

  get isLevel80(): boolean {
    return !!(this.userHistory && this.userHistory.some(row => row.level !== null && row.level !== undefined && row.level >= 80));
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['userHistory'] && this.userHistory && this.userHistory.length > 0) {
      if (this.isLevel80 && this.selectedMetric === 'level') {
        this.selectedMetric = 'total_xp';
      }
      setTimeout(() => this.updateChart(), 0);
    }
  }

  setMetric(metric: 'level' | 'distance_walked' | 'caught' | 'stop_visited' | 'total_xp' | 'stardust'): void {
    if (metric === 'level' && this.isLevel80) {
      return;
    }
    this.selectedMetric = metric;
    this.updateChart();
  }

  private rebuildChart(): void {
    if (this.chartInstance) {
      this.chartInstance.destroy();
      this.chartInstance = null;
    }
    setTimeout(() => this.updateChart(), 0);
  }

  private getThemeColors() {
    const styles = getComputedStyle(document.documentElement);
    const read = (name: string, fallback: string) =>
      styles.getPropertyValue(name).trim() || fallback;
    return {
      textPrimary: read('--color-text-primary', '#1A1A1A'),
      textSecondary: read('--color-text-secondary', '#6B6B6B'),
      surface: read('--color-surface', '#FFFFFF'),
      border: read('--color-border', 'rgba(0, 0, 0, 0.08)')
    };
  }

  private updateChart(): void {
    if (!this.progressChartRef) return;
    if (this.isLevel80 && this.selectedMetric === 'level') {
      this.selectedMetric = 'total_xp';
    }
    const validHistory = this.userHistory
      .filter(row => row[this.selectedMetric] !== null && row[this.selectedMetric] !== undefined)
      .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
    if (validHistory.length === 0) return;

    const ctx = this.progressChartRef.nativeElement.getContext('2d');
    if (!ctx) return;

    const theme = this.getThemeColors();
    const labels = validHistory.map(row => new Date(row.created_at).toLocaleDateString());
    const data = validHistory.map(row => row[this.selectedMetric]);

    let labelText = '';
    let themeColor = '#D4AA7D'; // Default Sandy Clay
    switch (this.selectedMetric) {
      case 'level': labelText = 'Level'; themeColor = theme.textPrimary; break;
      case 'distance_walked': labelText = 'Distance Walked (km)'; themeColor = '#8FA6A0'; break; // Dusty sage
      case 'caught': labelText = 'Pokémon Caught'; themeColor = '#A8B474'; break; // Olive
      case 'stop_visited': labelText = 'Pokéstops Visited'; themeColor = theme.textPrimary; break;
      case 'total_xp': labelText = 'Total XP'; themeColor = '#D4AA7D'; break; // Sandy Clay
      case 'stardust': labelText = 'Stardust'; themeColor = '#B08D9E'; break; // Dusty mauve
    }

    const isLevel = this.selectedMetric === 'level';

    const gradient = ctx.createLinearGradient(0, 0, 0, 400);
    const hexToRgb = (hex: string) => {
      const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
      return result ? `${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)}` : '212, 170, 125';
    };
    const rgbColor = hexToRgb(themeColor);
    
    gradient.addColorStop(0, `rgba(${rgbColor}, 0.2)`);
    gradient.addColorStop(1, `rgba(${rgbColor}, 0)`);

    if (this.chartInstance) {
      this.chartInstance.data.labels = labels;
      this.chartInstance.data.datasets[0].data = data;
      this.chartInstance.data.datasets[0].label = labelText;
      (this.chartInstance.data.datasets[0] as any).borderColor = themeColor;
      (this.chartInstance.data.datasets[0] as any).backgroundColor = gradient;
      (this.chartInstance.data.datasets[0] as any).pointBackgroundColor = themeColor;
      (this.chartInstance.data.datasets[0] as any).pointHoverBorderColor = themeColor;
      
      if (this.chartInstance.options.plugins && this.chartInstance.options.plugins.tooltip) {
        this.chartInstance.options.plugins.tooltip.borderColor = `rgba(${rgbColor}, 0.1)`;
      }

      if (this.chartInstance.options.scales && this.chartInstance.options.scales['y']) {
        this.chartInstance.options.scales['y'].max = isLevel ? 80 : undefined;
      }
      this.chartInstance.update();
      return;
    }

    this.chartInstance = new Chart(ctx, {
      type: 'line',
      data: {
        labels,
        datasets: [{
          label: labelText,
          data,
          borderColor: themeColor,
          backgroundColor: gradient,
          borderWidth: 3,
          tension: 0.4, // Smooth daylight curves
          fill: true,
          pointBackgroundColor: themeColor,
          pointRadius: 0,
          pointHoverRadius: 6,
          pointHoverBackgroundColor: theme.surface,
          pointHoverBorderColor: themeColor,
          pointHoverBorderWidth: 3
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: {
          duration: 1500,
          easing: 'easeOutQuart'
        },
        interaction: {
          mode: 'index',
          intersect: false,
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: theme.surface,
            titleColor: theme.textPrimary,
            bodyColor: theme.textPrimary,
            borderColor: theme.border,
            borderWidth: 1,
            padding: 12,
            displayColors: true,
            usePointStyle: true,
            boxPadding: 6,
            cornerRadius: 12, // Soft rounded tooltips
            titleFont: { family: "'Inter', sans-serif", weight: 'bold' },
            bodyFont: { family: "'Inter', sans-serif" },
            callbacks: {
              label: function(context) {
                let label = context.dataset.label || '';
                if (label) {
                  label += ': ';
                }
                if (context.parsed.y !== null) {
                  label += context.parsed.y.toLocaleString();
                }
                return label;
              }
            }
          }
        },
        scales: {
          x: {
            grid: { display: false },
            border: { display: false },
            ticks: { color: theme.textSecondary, font: { family: "'Inter', sans-serif" } }
          },
          y: {
            max: isLevel ? 80 : undefined,
            grid: {
              color: theme.border,
              tickLength: 0
            },
            border: { display: false },
            ticks: { color: theme.textSecondary, font: { family: "'Inter', sans-serif" } }
          }
        }
      }
    });
  }
}
