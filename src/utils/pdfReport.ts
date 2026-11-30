import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  AutoReloadConfig,
  ConnectorStatus,
  ContentItem,
  PlatformSummary,
  SpikeAlert,
} from '../types';
import {formatNumber, PLATFORM_LABELS} from './formatters';

export interface PdfReportOptions {
  title: string;
  periodLabel: string;
  operatorName: string;
  screenCount: number;
  includeExecutiveSummary: boolean;
  includePlatformMatrix: boolean;
  includeTopContent: boolean;
  includeSpikeAlerts: boolean;
  includeConnectivityStatus: boolean;
  platformSummaries: PlatformSummary[];
  contentItems: ContentItem[];
  spikeAlerts: SpikeAlert[];
  autoReloadConfig: AutoReloadConfig;
  connectors: ConnectorStatus[];
}

export function generateAdministrativePdfReport(opts: PdfReportOptions): string {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const generatedAt = new Date().toLocaleString('id-ID', {
    dateStyle: 'long',
    timeStyle: 'short',
  });

  // Header band
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 210, 32, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text(opts.title || 'Laporan Administratif Multi-Screen & Analitik', 14, 14);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(203, 213, 225);
  doc.text(
    `GridPulse Studio  |  Periode: ${opts.periodLabel}  |  Operator: ${opts.operatorName}`,
    14,
    21,
  );
  doc.text(`Dicetak pada: ${generatedAt}`, 14, 26.5);

  let cursorY = 40;

  if (opts.includeExecutiveSummary) {
    const totalViews = opts.platformSummaries.reduce((acc, p) => acc + p.totalViews, 0);
    const avgRetention =
      opts.platformSummaries.length > 0
        ? opts.platformSummaries.reduce((acc, p) => acc + p.avgRetentionPct, 0) /
          opts.platformSummaries.length
        : 0;
    const totalVelocity = opts.platformSummaries.reduce((acc, p) => acc + p.velocityPerMin, 0);

    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('1. Ringkasan Eksekutif Operasional', 14, cursorY);
    cursorY += 4;

    autoTable(doc, {
      startY: cursorY,
      head: [['Metrik Utama', 'Nilai Terukur', 'Keterangan']],
      body: [
        [
          'Total Layar Aktif Tersinkronisasi',
          `${formatNumber(opts.screenCount)} Layar`,
          'Rentang operasional 1.000 – 10.000 layar',
        ],
        [
          'Akumulasi Tayangan Lintas Platform',
          formatNumber(totalViews),
          'YouTube Shorts, Reels, TikTok & Instagram',
        ],
        [
          'Rata-rata Retensi Pemirsa',
          `${avgRetention.toFixed(1)}%`,
          'Rata-rata tertimbang seluruh konten aktif',
        ],
        [
          'Kecepatan Tayangan Saat Ini',
          `${formatNumber(totalVelocity)} tayangan/menit`,
          'Telemetri aliran API real-time',
        ],
        [
          'Notifikasi Lonjakan Tercatat',
          `${opts.spikeAlerts.length} peristiwa`,
          `${opts.spikeAlerts.filter((a) => !a.read).length} belum ditinjau`,
        ],
      ],
      theme: 'grid',
      headStyles: {fillColor: [30, 41, 59], textColor: 255, fontSize: 9},
      bodyStyles: {fontSize: 8.8, textColor: [30, 41, 59]},
      margin: {left: 14, right: 14},
    });

    cursorY = ((doc as unknown as {lastAutoTable?: {finalY: number}}).lastAutoTable?.finalY ?? cursorY) + 10;
  }

  if (opts.includePlatformMatrix) {
    if (cursorY > 235) {
      doc.addPage();
      cursorY = 18;
    }
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('2. Matriks Performa per Platform', 14, cursorY);
    cursorY += 4;

    autoTable(doc, {
      startY: cursorY,
      head: [['Platform', 'Layar Aktif', 'Total Tayangan', 'Retensi', 'Engagement', 'Velocity/Mnt']],
      body: opts.platformSummaries.map((p) => [
        p.label,
        formatNumber(p.activeScreens),
        formatNumber(p.totalViews),
        `${p.avgRetentionPct.toFixed(1)}%`,
        `${p.avgEngagementPct.toFixed(1)}%`,
        `${formatNumber(p.velocityPerMin)}/mnt`,
      ]),
      theme: 'striped',
      headStyles: {fillColor: [37, 99, 235], textColor: 255, fontSize: 9},
      bodyStyles: {fontSize: 8.6, textColor: [30, 41, 59]},
      margin: {left: 14, right: 14},
    });

    cursorY = ((doc as unknown as {lastAutoTable?: {finalY: number}}).lastAutoTable?.finalY ?? cursorY) + 10;
  }

  if (opts.includeTopContent) {
    if (cursorY > 220) {
      doc.addPage();
      cursorY = 18;
    }
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('3. Performa Konten Terpusat', 14, cursorY);
    cursorY += 4;

    const sortedContent = [...opts.contentItems].sort((a, b) => b.views - a.views);
    autoTable(doc, {
      startY: cursorY,
      head: [['Judul Konten', 'Platform', 'Kreator', 'Tayangan', 'Engagement', 'Pertumbuhan']],
      body: sortedContent.map((c) => [
        c.title,
        PLATFORM_LABELS[c.platform],
        c.creator,
        formatNumber(c.views),
        `${c.engagementPct.toFixed(1)}%`,
        `+${c.growthDeltaPct.toFixed(1)}%`,
      ]),
      theme: 'grid',
      headStyles: {fillColor: [30, 41, 59], textColor: 255, fontSize: 8.8},
      bodyStyles: {fontSize: 8.2, textColor: [30, 41, 59]},
      columnStyles: {0: {cellWidth: 62}},
      margin: {left: 14, right: 14},
    });

    cursorY = ((doc as unknown as {lastAutoTable?: {finalY: number}}).lastAutoTable?.finalY ?? cursorY) + 10;
  }

  if (opts.includeSpikeAlerts) {
    if (cursorY > 230) {
      doc.addPage();
      cursorY = 18;
    }
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('4. Riwayat Notifikasi Lonjakan Performa', 14, cursorY);
    cursorY += 4;

    autoTable(doc, {
      startY: cursorY,
      head: [['Waktu', 'Platform', 'Konten', 'Lonjakan', 'Velocity']],
      body:
        opts.spikeAlerts.length > 0
          ? opts.spikeAlerts.slice(0, 12).map((s) => [
              new Date(s.triggeredAt).toLocaleTimeString('id-ID'),
              PLATFORM_LABELS[s.platform],
              s.contentTitle,
              `+${s.growthDeltaPct.toFixed(1)}%`,
              `${formatNumber(s.velocityPerMin)}/mnt`,
            ])
          : [['-', '-', 'Tidak ada lonjakan tercatat pada sesi ini.', '-', '-']],
      theme: 'striped',
      headStyles: {fillColor: [220, 38, 38], textColor: 255, fontSize: 8.8},
      bodyStyles: {fontSize: 8.2, textColor: [30, 41, 59]},
      margin: {left: 14, right: 14},
    });

    cursorY = ((doc as unknown as {lastAutoTable?: {finalY: number}}).lastAutoTable?.finalY ?? cursorY) + 10;
  }

  if (opts.includeConnectivityStatus) {
    if (cursorY > 230) {
      doc.addPage();
      cursorY = 18;
    }
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('5. Konfigurasi Auto-Reload & Konektor API Pihak Ketiga', 14, cursorY);
    cursorY += 4;

    autoTable(doc, {
      startY: cursorY,
      head: [['Parameter / Konektor', 'Status', 'Konfigurasi']],
      body: [
        [
          'Auto-Reload Gangguan Internet',
          opts.autoReloadConfig.enabled ? 'Aktif' : 'Nonaktif',
          `Timer Manual: ${opts.autoReloadConfig.intervalSeconds} detik (${
            opts.autoReloadConfig.mode === 'screens_only'
              ? 'Reload Layar Terdampak'
              : 'Reload Penuh Halaman'
          })`,
        ],
        ...opts.connectors.map((c) => [
          c.name,
          c.configured ? 'Terhubung (Env API)' : 'Mode Endpoint / oEmbed Publik',
          c.endpointHint,
        ]),
      ],
      theme: 'grid',
      headStyles: {fillColor: [30, 41, 59], textColor: 255, fontSize: 8.8},
      bodyStyles: {fontSize: 8.2, textColor: [30, 41, 59]},
      margin: {left: 14, right: 14},
    });
  }

  const fileName = `Laporan_GridPulse_${new Date().toISOString().slice(0, 10)}.pdf`;
  doc.save(fileName);
  return fileName;
}
