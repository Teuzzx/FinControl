const PDFGenerator = {
  async generate(month, year) {
    App.showToast('Gerando PDF...', 'info');

    const user = Storage.getCurrentUser();
    const transactions = Storage.getMonthTransactions(month, year);
    const fixedExpenses = Storage.getFixedExpenses();
    const categories = Storage.getCategories();

    const incomes = transactions.filter(t => t.type === 'income');
    const expenses = transactions.filter(t => t.type === 'expense');

    const totalIncome = Utils.totalByField(incomes, 'value');
    const totalExpense = Utils.totalByField(expenses, 'value');
    const balance = totalIncome - totalExpense;
    const savings = Math.max(0, balance);
    const spendPercent = totalIncome > 0 ? Utils.percentage(totalExpense, totalIncome) : 0;
    const daysInMonth = Utils.daysInMonth(month, year);
    const dailyAvgExpense = daysInMonth > 0 ? totalExpense / daysInMonth : 0;
    const dailyAvgIncome = daysInMonth > 0 ? totalIncome / daysInMonth : 0;

    const expenseByCategory = Utils.groupBy(expenses, 'categoryId');
    const incomeByCategory = Utils.groupBy(incomes, 'categoryId');

    const topExpenseCat = Object.entries(expenseByCategory)
      .sort(([, a], [, b]) => Utils.totalByField(b, 'value') - Utils.totalByField(a, 'value'))[0];
    const topIncomeCat = Object.entries(incomeByCategory)
      .sort(([, a], [, b]) => Utils.totalByField(b, 'value') - Utils.totalByField(a, 'value'))[0];

    const expenseByDay = Utils.groupBy(expenses, 'date');
    const incomeByDay = Utils.groupBy(incomes, 'date');

    let maxExpenseDay = { date: '', value: 0 };
    let maxIncomeDay = { date: '', value: 0 };
    Object.entries(expenseByDay).forEach(([date, items]) => {
      const total = Utils.totalByField(items, 'value');
      if (total > maxExpenseDay.value) { maxExpenseDay = { date, value: total }; }
    });
    Object.entries(incomeByDay).forEach(([date, items]) => {
      const total = Utils.totalByField(items, 'value');
      if (total > maxIncomeDay.value) { maxIncomeDay = { date, value: total }; }
    });

    try {
      await this.loadLibraries();
      const { jsPDF } = window.jspdf;
      const doc = new jsPDF('p', 'mm', 'a4');
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      const margin = 20;
      const contentWidth = pageWidth - 2 * margin;
      let yPos = margin;

      const primaryColor = [108, 92, 231];
      const secondaryColor = [0, 206, 201];
      const successColor = [0, 184, 148];
      const dangerColor = [255, 118, 117];
      const textColor = [45, 52, 54];
      const textLight = [99, 110, 114];
      const bgLight = [248, 249, 250];

      const addFooter = () => {
        const footerY = pageHeight - 10;
        doc.setFontSize(8);
        doc.setTextColor(180);
        doc.text('Relatório gerado automaticamente pelo Sistema de Controle Financeiro.', margin, footerY);
        doc.text(`Página ${doc.internal.getNumberOfPages()}`, pageWidth - margin, footerY, { align: 'right' });
      };

      const checkPageBreak = (neededSpace) => {
        if (yPos + neededSpace > pageHeight - 20) {
          addFooter();
          doc.addPage();
          yPos = margin + 10;
        }
      };

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(28);
      doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
      doc.text('FinControl', margin, yPos + 10);
      yPos += 20;

      doc.setFontSize(22);
      doc.setTextColor(textColor[0], textColor[1], textColor[2]);
      doc.text('Relatório Financeiro Mensal', margin, yPos);
      yPos += 10;

      doc.setFontSize(12);
      doc.setTextColor(textLight[0], textLight[1], textLight[2]);
      const monthName = Utils.getMonthName(month);
      doc.text(`${monthName} de ${year}`, margin, yPos);
      yPos += 8;
      doc.text(`Gerado em: ${Utils.formatDateTime(Utils.nowISO())}`, margin, yPos);
      yPos += 6;
      doc.text(`Usuário: ${user?.name || '---'}`, margin, yPos);
      yPos += 15;

      doc.setDrawColor(primaryColor[0], primaryColor[1], primaryColor[2]);
      doc.setLineWidth(0.5);
      doc.line(margin, yPos, pageWidth - margin, yPos);
      yPos += 12;

      doc.setFontSize(16);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(textColor[0], textColor[1], textColor[2]);
      doc.text('Resumo Executivo', margin, yPos);
      yPos += 10;

      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      const summaryItems = [
        ['Saldo Inicial', 'R$ 0,00'],
        ['Total de Receitas', `R$ ${totalIncome.toFixed(2)}`],
        ['Total de Despesas', `R$ ${totalExpense.toFixed(2)}`],
        ['Saldo Final', `R$ ${balance.toFixed(2)}`],
        ['Economia Obtida', `R$ ${savings.toFixed(2)}`],
        ['% Gasto em Relação às Receitas', `${spendPercent}%`],
        ['Média Diária de Gastos', `R$ ${dailyAvgExpense.toFixed(2)}`],
        ['Média Diária de Ganhos', `R$ ${dailyAvgIncome.toFixed(2)}`],
        ['Quantidade de Movimentações', `${transactions.length}`],
        ['Maior Receita', `R$ ${(Utils.sortBy(incomes, 'value', 'desc')[0]?.value || 0).toFixed(2)}`],
        ['Maior Despesa', `R$ ${(Utils.sortBy(expenses, 'value', 'desc')[0]?.value || 0).toFixed(2)}`]
      ];

      const col1X = margin;
      const col2X = pageWidth / 2;
      const rowH = 6;

      summaryItems.forEach((item, i) => {
        const col = i < 6 ? 0 : 1;
        const idx = i < 6 ? i : i - 6;
        const x = col === 0 ? col1X : col2X;
        const yy = yPos + idx * rowH;

        doc.setTextColor(textLight[0], textLight[1], textLight[2]);
        doc.text(item[0], x, yy);
        doc.setTextColor(textColor[0], textColor[1], textColor[2]);
        doc.setFont('helvetica', 'bold');
        doc.text(item[1], x + 90, yy);
        doc.setFont('helvetica', 'normal');

        if (i === 5) {
          yPos = yy + rowH + 8;
        }
      });
      yPos += 8;

      doc.setDrawColor(200);
      doc.setLineWidth(0.3);
      doc.line(margin, yPos, pageWidth - margin, yPos);
      yPos += 10;

      if (incomes.length > 0) {
        checkPageBreak(40 + incomes.length * 6);
        doc.setFontSize(14);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(successColor[0], successColor[1], successColor[2]);
        doc.text('Receitas', margin, yPos);
        yPos += 8;

        doc.setFontSize(9);
        doc.setTextColor(textLight[0], textLight[1], textLight[2]);
        doc.setFont('helvetica', 'bold');

        doc.setFillColor(bgLight[0], bgLight[1], bgLight[2]);
        doc.rect(margin, yPos - 4, contentWidth, 6, 'F');
        doc.text('Nome', margin + 2, yPos);
        doc.text('Categoria', margin + 55, yPos);
        doc.text('Data', margin + 100, yPos);
        doc.text('Valor', pageWidth - margin - 5, yPos, { align: 'right' });
        yPos += 8;

        doc.setFont('helvetica', 'normal');
        doc.setTextColor(textColor[0], textColor[1], textColor[2]);

        incomes.forEach(t => {
          checkPageBreak(6);
          const cat = categories.find(c => c.id === t.categoryId);
          doc.text(t.name.substring(0, 25), margin + 2, yPos);
          doc.text(cat?.name?.substring(0, 15) || '---', margin + 55, yPos);
          doc.text(Utils.formatDate(t.date), margin + 100, yPos);
          doc.setFont('helvetica', 'bold');
          doc.setTextColor(successColor[0], successColor[1], successColor[2]);
          doc.text(`R$ ${t.value.toFixed(2)}`, pageWidth - margin - 5, yPos, { align: 'right' });
          doc.setFont('helvetica', 'normal');
          doc.setTextColor(textColor[0], textColor[1], textColor[2]);
          yPos += 6;
        });

        doc.setDrawColor(successColor[0], successColor[1], successColor[2]);
        doc.setLineWidth(0.5);
        doc.line(margin + 2, yPos - 2, pageWidth - margin - 2, yPos - 2);
        doc.setFont('helvetica', 'bold');
        doc.text('Total Receitas', margin + 2, yPos + 2);
        doc.setTextColor(successColor[0], successColor[1], successColor[2]);
        doc.text(`R$ ${totalIncome.toFixed(2)}`, pageWidth - margin - 5, yPos + 2, { align: 'right' });
        doc.setTextColor(textColor[0], textColor[1], textColor[2]);
        yPos += 10;
      }

      if (expenses.length > 0) {
        checkPageBreak(40 + expenses.length * 6);
        doc.setFontSize(14);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(dangerColor[0], dangerColor[1], dangerColor[2]);
        doc.text('Despesas', margin, yPos);
        yPos += 8;

        doc.setFontSize(9);
        doc.setTextColor(textLight[0], textLight[1], textLight[2]);
        doc.setFont('helvetica', 'bold');

        doc.setFillColor(bgLight[0], bgLight[1], bgLight[2]);
        doc.rect(margin, yPos - 4, contentWidth, 6, 'F');
        doc.text('Nome', margin + 2, yPos);
        doc.text('Categoria', margin + 55, yPos);
        doc.text('Data', margin + 100, yPos);
        doc.text('Valor', pageWidth - margin - 5, yPos, { align: 'right' });
        yPos += 8;

        doc.setFont('helvetica', 'normal');
        doc.setTextColor(textColor[0], textColor[1], textColor[2]);

        expenses.forEach(t => {
          checkPageBreak(6);
          const cat = categories.find(c => c.id === t.categoryId);
          doc.text(t.name.substring(0, 25), margin + 2, yPos);
          doc.text(cat?.name?.substring(0, 15) || '---', margin + 55, yPos);
          doc.text(Utils.formatDate(t.date), margin + 100, yPos);
          doc.setFont('helvetica', 'bold');
          doc.setTextColor(dangerColor[0], dangerColor[1], dangerColor[2]);
          doc.text(`R$ ${t.value.toFixed(2)}`, pageWidth - margin - 5, yPos, { align: 'right' });
          doc.setFont('helvetica', 'normal');
          doc.setTextColor(textColor[0], textColor[1], textColor[2]);
          yPos += 6;
        });

        doc.setDrawColor(dangerColor[0], dangerColor[1], dangerColor[2]);
        doc.setLineWidth(0.5);
        doc.line(margin + 2, yPos - 2, pageWidth - margin - 2, yPos - 2);
        doc.setFont('helvetica', 'bold');
        doc.text('Total Despesas', margin + 2, yPos + 2);
        doc.setTextColor(dangerColor[0], dangerColor[1], dangerColor[2]);
        doc.text(`R$ ${totalExpense.toFixed(2)}`, pageWidth - margin - 5, yPos + 2, { align: 'right' });
        doc.setTextColor(textColor[0], textColor[1], textColor[2]);
        yPos += 10;
      }

      if (fixedExpenses.length > 0) {
        checkPageBreak(30 + fixedExpenses.length * 6);
        doc.setFontSize(14);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
        doc.text('Contas Fixas', margin, yPos);
        yPos += 8;

        doc.setFontSize(9);
        doc.setTextColor(textLight[0], textLight[1], textLight[2]);
        doc.setFont('helvetica', 'bold');

        doc.setFillColor(bgLight[0], bgLight[1], bgLight[2]);
        doc.rect(margin, yPos - 4, contentWidth, 6, 'F');
        doc.text('Nome', margin + 2, yPos);
        doc.text('Valor', margin + 100, yPos);
        doc.text('Vencimento', margin + 130, yPos);
        doc.text('Situação', pageWidth - margin - 5, yPos, { align: 'right' });
        yPos += 8;

        doc.setFont('helvetica', 'normal');
        doc.setTextColor(textColor[0], textColor[1], textColor[2]);

        fixedExpenses.forEach(fe => {
          checkPageBreak(6);
          doc.text(fe.name.substring(0, 30), margin + 2, yPos);
          doc.setFont('helvetica', 'bold');
          doc.text(`R$ ${fe.value.toFixed(2)}`, margin + 100, yPos);
          doc.setFont('helvetica', 'normal');
          doc.text(`Dia ${fe.dueDay}`, margin + 130, yPos);
          const statusText = fe.status === 'paid' ? 'Paga' : fe.status === 'pending' ? 'Pendente' : 'Atrasada';
          doc.setTextColor(
            fe.status === 'paid' ? successColor[0] : fe.status === 'pending' ? 253 : dangerColor[0],
            fe.status === 'paid' ? successColor[1] : fe.status === 'pending' ? 203 : dangerColor[1],
            fe.status === 'paid' ? successColor[2] : fe.status === 'pending' ? 110 : dangerColor[2]
          );
          doc.text(statusText, pageWidth - margin - 5, yPos, { align: 'right' });
          doc.setTextColor(textColor[0], textColor[1], textColor[2]);
          yPos += 6;
        });
        yPos += 8;
      }

      checkPageBreak(40);
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
      doc.text('Estatísticas', margin, yPos);
      yPos += 10;

      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      const stats = [
        ['Categoria que mais gastou:', topExpenseCat ? categories.find(c => c.id === topExpenseCat[0])?.name || '---' : '---'],
        ['Categoria que mais recebeu:', topIncomeCat ? categories.find(c => c.id === topIncomeCat[0])?.name || '---' : '---'],
        ['Dia de maior gasto:', maxExpenseDay.date ? `${Utils.formatDate(maxExpenseDay.date)} (R$ ${maxExpenseDay.value.toFixed(2)})` : '---'],
        ['Dia de maior receita:', maxIncomeDay.date ? `${Utils.formatDate(maxIncomeDay.date)} (R$ ${maxIncomeDay.value.toFixed(2)})` : '---'],
        ['Quantidade total de registros:', `${transactions.length}`],
        ['Economia acumulada:', `R$ ${savings.toFixed(2)}`],
        ['Saldo restante:', `R$ ${balance.toFixed(2)}`]
      ];

      stats.forEach(([label, value]) => {
        checkPageBreak(6);
        doc.setTextColor(textLight[0], textLight[1], textLight[2]);
        doc.text(label, margin, yPos);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(textColor[0], textColor[1], textColor[2]);
        doc.text(value, margin + 85, yPos);
        doc.setFont('helvetica', 'normal');
        yPos += 7;
      });

      addFooter();

      const fileName = `relatorio-financeiro-${Utils.getMonthName(month)}-${year}.pdf`;
      doc.save(fileName);
      Storage.saveReport({
        month,
        year,
        fileName,
        generatedAt: Utils.nowISO(),
        userId: user?.id || ''
      });
      App.showToast('PDF gerado com sucesso!', 'success');
    } catch (error) {
      console.error('Erro ao gerar PDF:', error);
      App.showToast('Erro ao gerar PDF. Tente novamente.', 'error');
    }
  },

  async loadLibraries() {
    if (window.jspdf) return;
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
      script.onload = resolve;
      script.onerror = reject;
      document.head.appendChild(script);
    });
  }
};

window.PDFGenerator = PDFGenerator;
