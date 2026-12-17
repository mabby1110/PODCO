<!--
  RESUMEN IA:
  Componente Svelte 5 + ECharts (Gráfico de Dona / Pie).
  Función: Muestra la distribución de clientes o del total de oportunidades agrupados por el campo `sector`.
  Características: Excluye agente "pruebas", incluye alternador (Clientes vs. Oportunidades), agrupa sectores minoritarios en "Otros" (>7) y adapta leyenda/radio con ResizeObserver para móvil y PC.
  Props: `clientes` (array de objetos cliente con `sector`, `agentes.nombre` y `oportunidades`).
-->
<script lang="ts">
	import * as echarts from 'echarts';

	interface Cliente {
		sector?: string | null;
		agentes?: { nombre?: string | null } | null;
		oportunidades?: any[] | null;
	}

	interface Props {
		clientes?: Cliente[];
	}

	let { clientes = [] }: Props = $props();

	let chartContainer = $state<HTMLDivElement>();
	let chart = $state<echarts.ECharts>();
	let containerWidth = $state(800);
	let modo = $state<'clientes' | 'oportunidades'>('clientes');

	let isMobile = $derived(containerWidth < 640);

	let clientesValidos = $derived(
		clientes.filter((c) => c.agentes?.nombre?.toLowerCase() !== 'pruebas')
	);

	let chartData = $derived.by(() => {
		const conteo = new Map<string, number>();

		for (const c of clientesValidos) {
			const sector = (c.sector || 'Sin sector').trim();
			const incremento =
				modo === 'clientes' ? 1 : Array.isArray(c.oportunidades) ? c.oportunidades.length : 0;

			if (incremento > 0) {
				conteo.set(sector, (conteo.get(sector) || 0) + incremento);
			}
		}

		const ordenado = Array.from(conteo.entries())
			.map(([name, value]) => ({ name, value }))
			.sort((a, b) => b.value - a.value);

		// Agrupar sectores pequeños en "Otros" para mantener la dona legible
		const MAX_SECTORES = 7;
		let datos = ordenado;
		if (ordenado.length > MAX_SECTORES) {
			const principales = ordenado.slice(0, MAX_SECTORES);
			const resto = ordenado.slice(MAX_SECTORES).reduce((acc, item) => acc + item.value, 0);
			datos = [...principales, { name: 'Otros', value: resto }];
		}

		const total = datos.reduce((acc, d) => acc + d.value, 0);

		return {
			datos,
			total,
			totalSectores: ordenado.length
		};
	});

	$effect(() => {
		if (!chartContainer) return;

		chart = echarts.init(chartContainer);
		containerWidth = chartContainer.clientWidth;

		const observer = new ResizeObserver((entries) => {
			for (const entry of entries) {
				containerWidth = entry.contentRect.width;
			}
			chart?.resize();
		});

		observer.observe(chartContainer);

		return () => {
			observer.disconnect();
			chart?.dispose();
		};
	});

	$effect(() => {
		if (!chart) return;

		const option: echarts.EChartsCoreOption = {
			title: {
				text: modo === 'clientes' ? 'Clientes por sector' : 'Oportunidades por sector',
				left: 'center',
				textStyle: { fontSize: isMobile ? 14 : 16 }
			},
			tooltip: {
				trigger: 'item',
				formatter: '{b}<br/><b>{c}</b> ({d}%)'
			},
			legend: {
				type: 'scroll',
				orient: isMobile ? 'horizontal' : 'vertical',
				left: isMobile ? 'center' : 'left',
				top: isMobile ? undefined : 'middle',
				bottom: isMobile ? 0 : undefined,
				textStyle: { fontSize: isMobile ? 11 : 12 }
			},
			series: [
				{
					name: modo === 'clientes' ? 'Clientes' : 'Oportunidades',
					type: 'pie',
					radius: isMobile ? ['40%', '68%'] : ['45%', '75%'],
					center: isMobile ? ['50%', '48%'] : ['62%', '54%'],
					avoidLabelOverlap: true,
					itemStyle: {
						borderRadius: 6,
						borderColor: '#fff',
						borderWidth: 2
					},
					label: {
						show: !isMobile,
						formatter: '{d}%',
						fontSize: 12
					},
					data: chartData.datos
				}
			]
		};

		chart.setOption(option, true);
	});
</script>

<div class="pan honey grafica admin-border">
	<div class="header">
		<div class="metricas">
			<div class="total-container">
				<span class="total-label">
					{modo === 'clientes' ? 'Total clientes' : 'Total oportunidades'}
				</span>
				<strong class="total-number">{chartData.total}</strong>
			</div>
			<div class="total-container">
				<span class="total-label">Sectores activos</span>
				<strong class="total-number">{chartData.totalSectores}</strong>
			</div>
		</div>

		<div class="toggle-group" role="group" aria-label="Métrica por sector">
			<button type="button" class:active={modo === 'clientes'} onclick={() => (modo = 'clientes')}>
				Clientes
			</button>
			<button
				type="button"
				class:active={modo === 'oportunidades'}
				onclick={() => (modo = 'oportunidades')}
			>
				Oportunidades
			</button>
		</div>
	</div>

	<div class="chart-wrapper" bind:this={chartContainer}></div>
</div>

<style>
	.grafica {
		display: flex;
		flex-direction: column;
		width: 100%;
		min-height: 420px;
		max-height: 60vh;
	}
	.header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		flex-wrap: wrap;
		gap: 12px;
		margin-bottom: 12px;
	}
	.metricas {
		display: flex;
		gap: 20px;
	}
	.total-container {
		display: flex;
		flex-direction: column;
		gap: 2px;
	}
	.total-label {
		font-size: 12px;
		color: #64748b;
	}
	.total-number {
		font-size: 24px;
		font-weight: 700;
		color: #1e293b;
		line-height: 1.1;
	}
	.toggle-group {
		display: inline-flex;
		background: #f1f5f9;
		padding: 3px;
		border-radius: 8px;
		gap: 4px;
	}
	.toggle-group button {
		border: none;
		background: transparent;
		padding: 6px 12px;
		font-size: 13px;
		font-weight: 600;
		color: #475569;
		border-radius: 6px;
		cursor: pointer;
	}
	.toggle-group button.active {
		background: #ffffff;
		color: #0f172a;
		box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
	}
	.chart-wrapper {
		width: 100%;
		flex: 1;
		min-height: 340px;
	}
	@media (max-width: 640px) {
		.total-number {
			font-size: 20px;
		}
		.toggle-group button {
			padding: 5px 10px;
			font-size: 12px;
		}
	}
</style>