
import { jsPDF } from 'jspdf';
import { Design } from '../types';

export class PdfService {
  async exportToPdf(designs: Design[], filename: string = 'threadstudio-bulk-manifest.pdf') {
    const pdf = new jsPDF('p', 'mm', 'a4');
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 10;
    const gridCols = 2;
    const itemWidth = (pageWidth - (margin * (gridCols + 1))) / gridCols;
    const itemHeight = itemWidth + 20; // Extra room for text
    
    let currentY = margin;
    let currentX = margin;
    let count = 0;

    for (let i = 0; i < designs.length; i++) {
      const design = designs[i];
      
      // Add new page if needed
      if (currentY + itemHeight > pageHeight) {
        pdf.addPage();
        currentY = margin;
        currentX = margin;
      }

      // Draw design image
      // Note: We're using base64 directly from the URL
      try {
        pdf.addImage(design.url, 'PNG', currentX, currentY, itemWidth, itemWidth);
      } catch (e) {
        console.error("PDF Image Error:", e);
      }

      // Add Metadata
      pdf.setFontSize(8);
      pdf.setTextColor(100);
      pdf.text(`ID: ${design.id}`, currentX, currentY + itemWidth + 5);
      pdf.text(`Style: ${design.style}`, currentX, currentY + itemWidth + 9);
      
      // Wrap prompt text
      const promptLines = pdf.splitTextToSize(design.prompt, itemWidth);
      pdf.text(promptLines, currentX, currentY + itemWidth + 13);

      // Move cursor
      count++;
      if (count % gridCols === 0) {
        currentX = margin;
        currentY += itemHeight + 5;
      } else {
        currentX += itemWidth + margin;
      }
    }

    pdf.save(filename);
  }
}

export const pdfService = new PdfService();
