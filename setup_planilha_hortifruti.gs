// ================================================================
// GERADOR DE PLANILHA — GESTÃO DE CONTRATOS DE HORTIFRUTI
// 3º CRPM — Paraná
//
// COMO USAR:
//   1. Abra uma planilha nova no Google Sheets
//   2. Menu Extensões → Apps Script
//   3. Cole este código, salve e execute criarPlanilha()
//   4. Autorize e aguarde — a planilha será montada automaticamente
// ================================================================

function criarPlanilha() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const ui = SpreadsheetApp.getUi();

  // Remove abas padrão desnecessárias
  const defaults = ['Página1','Sheet1','Plan1'];
  defaults.forEach(n => { const s = ss.getSheetByName(n); if(s) ss.deleteSheet(s); });

  // Cria as abas na ordem correta
  _criarAbaContratos(ss);
  _criarAbaNotasFiscais(ss);
  _criarAbaItensNF(ss);
  _criarAbaConsumoMensal(ss);
  _criarAbaAlertas(ss);
  _criarAbaPainel(ss);

  // Coloca PAINEL em primeiro e ativa
  ss.setActiveSheet(ss.getSheetByName('📊 PAINEL'));
  ss.moveActiveSheet(1);

  ui.alert('✅ Planilha criada com sucesso!\n\nComece pela aba 📋 CONTRATOS para cadastrar seus contratos.');
}

// ================================================================
// ABA: CONTRATOS
// ================================================================
function _criarAbaContratos(ss) {
  const sh = ss.insertSheet('📋 CONTRATOS');

  // Cabeçalho principal
  sh.getRange('A1:R1').merge().setValue('GESTÃO DE CONTRATOS — HORTIFRUTI')
    .setBackground('#1a3a5c').setFontColor('#ffffff').setFontSize(14).setFontWeight('bold')
    .setHorizontalAlignment('center').setVerticalAlignment('middle');
  sh.setRowHeight(1, 40);

  // Sub-cabeçalhos por grupo
  const grupos = [
    ['A2:D2','IDENTIFICAÇÃO DO CONTRATO','#2d6a9f'],
    ['E2:F2','VIGÊNCIA','#1a7a4a'],
    ['G2:H2','VALORES','#7a4a1a'],
    ['I2:L2','CÁLCULOS AUTOMÁTICOS','#5a1a7a'],
    ['M2:N2','INFORMAÇÕES','#1a5a7a'],
  ];
  grupos.forEach(([range, label, bg]) => {
    sh.getRange(range).merge().setValue(label)
      .setBackground(bg).setFontColor('#ffffff').setFontWeight('bold')
      .setHorizontalAlignment('center').setFontSize(10);
  });
  sh.setRowHeight(2, 28);

  // Cabeçalhos das colunas
  const headers = [
    'Nº Contrato','Unidade','Fornecedor','CNPJ Fornecedor',
    'Data Início','Data Fim',
    'Valor Total (R$)','Objeto do Contrato',
    'Valor Consumido (R$)','Saldo (R$)','% Consumido','Status',
    'Gestor do Contrato','Observações'
  ];
  const hRange = sh.getRange(3, 1, 1, headers.length);
  hRange.setValues([headers])
    .setBackground('#34495e').setFontColor('#ffffff').setFontWeight('bold')
    .setFontSize(10).setHorizontalAlignment('center').setVerticalAlignment('middle');
  sh.setRowHeight(3, 32);

  // Larguras das colunas
  const widths = [130,140,180,140,100,100,130,220,130,120,110,100,160,200];
  widths.forEach((w,i) => sh.setColumnWidth(i+1, w));

  // Fórmulas automáticas para linhas 4 a 103 (100 contratos)
  for (let r = 4; r <= 103; r++) {
    // Valor Consumido = SUMIF em NOTAS_FISCAIS pela coluna Nº Contrato
    sh.getRange(r, 9).setFormula(
      `=IFERROR(SUMIF('🧾 NOTAS_FISCAIS'!B:B,A${r},'🧾 NOTAS_FISCAIS'!H:H),0)`
    );
    // Saldo = Valor Total - Valor Consumido
    sh.getRange(r, 10).setFormula(
      `=IF(G${r}="","",G${r}-I${r})`
    );
    // % Consumido
    sh.getRange(r, 11).setFormula(
      `=IF(G${r}="","",IFERROR(I${r}/G${r},0))`
    );
    // Status automático
    sh.getRange(r, 12).setFormula(
      `=IF(A${r}="","",IF(F${r}<TODAY(),"🔴 VENCIDO",IF(F${r}-TODAY()<=30,"🟠 VENCENDO",IF(J${r}/G${r}<=0.1,"🔴 SALDO CRÍTICO",IF(J${r}/G${r}<=0.2,"🟠 SALDO BAIXO","🟢 NORMAL")))))`
    );
  }

  // Formatos
  sh.getRange('E4:F103').setNumberFormat('dd/mm/yyyy');
  sh.getRange('G4:G103').setNumberFormat('R$ #,##0.00');
  sh.getRange('I4:J103').setNumberFormat('R$ #,##0.00');
  sh.getRange('K4:K103').setNumberFormat('0.0%');

  // Formatação condicional — linha inteira por status
  const rules = sh.getConditionalFormatRules();
  rules.push(
    SpreadsheetApp.newConditionalFormatRule()
      .whenFormulaSatisfied(`=AND($A4<>"",DAYS($F4,TODAY())<=0)`)
      .setBackground('#fce4e4').setFontColor('#c0392b')
      .setRanges([sh.getRange('A4:N103')]).build()
  );
  rules.push(
    SpreadsheetApp.newConditionalFormatRule()
      .whenFormulaSatisfied(`=AND($A4<>"",DAYS($F4,TODAY())>0,DAYS($F4,TODAY())<=30)`)
      .setBackground('#fff3cd').setFontColor('#856404')
      .setRanges([sh.getRange('A4:N103')]).build()
  );
  rules.push(
    SpreadsheetApp.newConditionalFormatRule()
      .whenFormulaSatisfied(`=AND($A4<>"",IFERROR($J4/$G4,1)<=0.1)`)
      .setBackground('#fce4e4').setFontColor('#c0392b')
      .setRanges([sh.getRange('A4:N103')]).build()
  );
  sh.setConditionalFormatRules(rules);

  // Protege colunas de fórmulas
  const prot = sh.getRange('I4:L103').protect().setDescription('Fórmulas automáticas');
  prot.setWarningOnly(true);

  // Congela linhas de cabeçalho e primeira coluna
  sh.setFrozenRows(3);
  sh.setFrozenColumns(2);

  // Bordas na tabela
  sh.getRange('A3:N103').setBorder(true,true,true,true,true,true,'#cccccc',SpreadsheetApp.BorderStyle.SOLID);
  sh.getRange('A3:N3').setBorder(true,true,true,true,true,true,'#000000',SpreadsheetApp.BorderStyle.SOLID_MEDIUM);
}

// ================================================================
// ABA: NOTAS FISCAIS
// ================================================================
function _criarAbaNotasFiscais(ss) {
  const sh = ss.insertSheet('🧾 NOTAS_FISCAIS');

  sh.getRange('A1:K1').merge().setValue('REGISTRO DE NOTAS FISCAIS')
    .setBackground('#1a3a5c').setFontColor('#ffffff').setFontSize(14).setFontWeight('bold')
    .setHorizontalAlignment('center').setVerticalAlignment('middle');
  sh.setRowHeight(1, 40);

  const headers = [
    'Nº NF','Nº Contrato','Unidade','Fornecedor',
    'Data NF','Data Recebimento','Nº Empenho',
    'Valor Total NF (R$)','Status Pagamento','Conferida?','Observações'
  ];
  sh.getRange(2, 1, 1, headers.length).setValues([headers])
    .setBackground('#34495e').setFontColor('#ffffff').setFontWeight('bold')
    .setFontSize(10).setHorizontalAlignment('center').setVerticalAlignment('middle');
  sh.setRowHeight(2, 32);

  const widths = [110,120,140,180,100,120,120,140,140,100,200];
  widths.forEach((w,i) => sh.setColumnWidth(i+1, w));

  // Validação: Status Pagamento
  const statusRule = SpreadsheetApp.newDataValidation()
    .requireValueInList(['✅ Pago','⏳ Aguardando','🔴 Atrasado','📋 Em processo'], true)
    .setAllowInvalid(false).build();
  sh.getRange('I3:I1002').setDataValidation(statusRule);

  // Validação: Conferida?
  const confRule = SpreadsheetApp.newDataValidation()
    .requireValueInList(['✅ Sim','❌ Não'], true)
    .setAllowInvalid(false).build();
  sh.getRange('J3:J1002').setDataValidation(confRule);

  sh.getRange('E3:F1002').setNumberFormat('dd/mm/yyyy');
  sh.getRange('H3:H1002').setNumberFormat('R$ #,##0.00');

  // Condicional: NF não conferida = fundo amarelo
  const rules = sh.getConditionalFormatRules();
  rules.push(
    SpreadsheetApp.newConditionalFormatRule()
      .whenFormulaSatisfied(`=AND($A3<>"",$J3="❌ Não")`)
      .setBackground('#fff3cd')
      .setRanges([sh.getRange('A3:K1002')]).build()
  );
  rules.push(
    SpreadsheetApp.newConditionalFormatRule()
      .whenFormulaSatisfied(`=AND($A3<>"",$I3="🔴 Atrasado")`)
      .setBackground('#fce4e4')
      .setRanges([sh.getRange('A3:K1002')]).build()
  );
  sh.setConditionalFormatRules(rules);

  sh.setFrozenRows(2);
  sh.setFrozenColumns(2);
  sh.getRange('A2:K1002').setBorder(true,true,true,true,true,true,'#cccccc',SpreadsheetApp.BorderStyle.SOLID);
  sh.getRange('A2:K2').setBorder(true,true,true,true,true,true,'#000000',SpreadsheetApp.BorderStyle.SOLID_MEDIUM);
}

// ================================================================
// ABA: ITENS POR NF (detalhamento de itens)
// ================================================================
function _criarAbaItensNF(ss) {
  const sh = ss.insertSheet('📦 ITENS_NF');

  sh.getRange('A1:H1').merge().setValue('DETALHAMENTO DE ITENS POR NOTA FISCAL')
    .setBackground('#1a3a5c').setFontColor('#ffffff').setFontSize(14).setFontWeight('bold')
    .setHorizontalAlignment('center').setVerticalAlignment('middle');
  sh.setRowHeight(1, 40);

  const headers = ['Nº NF','Nº Contrato','Unidade','Item / Produto','Unid. Med.','Qtd Entregue','Preço Unit (R$)','Valor Total (R$)'];
  sh.getRange(2, 1, 1, headers.length).setValues([headers])
    .setBackground('#34495e').setFontColor('#ffffff').setFontWeight('bold')
    .setFontSize(10).setHorizontalAlignment('center').setVerticalAlignment('middle');
  sh.setRowHeight(2, 32);

  const widths = [110,120,140,220,80,100,120,130];
  widths.forEach((w,i) => sh.setColumnWidth(i+1, w));

  // Fórmula automática Valor Total
  for (let r = 3; r <= 2002; r++) {
    sh.getRange(r, 8).setFormula(`=IF(F${r}="","",F${r}*G${r})`);
  }

  sh.getRange('G3:H2002').setNumberFormat('R$ #,##0.00');
  sh.getRange('F3:F2002').setNumberFormat('#,##0.000');

  sh.setFrozenRows(2);
  sh.getRange('A2:H2002').setBorder(true,true,true,true,true,true,'#cccccc',SpreadsheetApp.BorderStyle.SOLID);
}

// ================================================================
// ABA: CONSUMO MENSAL
// ================================================================
function _criarAbaConsumoMensal(ss) {
  const sh = ss.insertSheet('📈 CONSUMO_MENSAL');

  sh.getRange('A1:N1').merge().setValue('CONSUMO MENSAL POR CONTRATO (Atualizado automaticamente)')
    .setBackground('#1a3a5c').setFontColor('#ffffff').setFontSize(14).setFontWeight('bold')
    .setHorizontalAlignment('center').setVerticalAlignment('middle');
  sh.setRowHeight(1, 40);

  // Instrução
  sh.getRange('A2:N2').merge()
    .setValue('Esta aba calcula automaticamente o consumo mensal com base nas Notas Fiscais registradas.')
    .setBackground('#eaf4fb').setFontColor('#1a3a5c').setFontSize(10).setHorizontalAlignment('center');

  // Cabeçalhos: contratos nas linhas, meses nas colunas
  const months = ['Nº Contrato','Unidade','Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez','TOTAL ANO'];
  sh.getRange(3, 1, 1, months.length).setValues([months])
    .setBackground('#34495e').setFontColor('#ffffff').setFontWeight('bold')
    .setFontSize(10).setHorizontalAlignment('center');
  sh.setRowHeight(3, 32);

  const ano = new Date().getFullYear();

  // Fórmulas para 50 linhas de contratos
  for (let r = 4; r <= 53; r++) {
    // Puxa o contrato e unidade da aba CONTRATOS
    sh.getRange(r, 1).setFormula(`=IFERROR(INDEX('📋 CONTRATOS'!A$4:A$103,${r-3}),"")`);
    sh.getRange(r, 2).setFormula(`=IFERROR(INDEX('📋 CONTRATOS'!B$4:B$103,${r-3}),"")`);

    // Para cada mês (colunas 3..14), SUMPRODUCT filtrando NF pelo contrato e pelo mês/ano
    for (let m = 1; m <= 12; m++) {
      const col = m + 2;
      sh.getRange(r, col).setFormula(
        `=IF(A${r}="","",IFERROR(SUMPRODUCT(('🧾 NOTAS_FISCAIS'!B$3:B$1002=A${r})*(MONTH('🧾 NOTAS_FISCAIS'!E$3:E$1002)=${m})*(YEAR('🧾 NOTAS_FISCAIS'!E$3:E$1002)=${ano})*('🧾 NOTAS_FISCAIS'!H$3:H$1002)),0))`
      );
    }
    // Total ano
    sh.getRange(r, 15).setFormula(`=IF(A${r}="","",SUM(C${r}:N${r}))`);
  }

  sh.getRange('C4:O53').setNumberFormat('R$ #,##0.00');
  sh.setColumnWidth(1, 130);
  sh.setColumnWidth(2, 140);
  for (let c = 3; c <= 15; c++) sh.setColumnWidth(c, 110);

  // Totais por mês na linha 54
  sh.getRange('A54:B54').merge().setValue('TOTAL GERAL').setFontWeight('bold').setBackground('#f0f0f0');
  for (let col = 3; col <= 15; col++) {
    sh.getRange(54, col).setFormula(`=SUM(${_col(col)}4:${_col(col)}53)`)
      .setNumberFormat('R$ #,##0.00').setFontWeight('bold').setBackground('#f0f0f0');
  }

  sh.setFrozenRows(3);
  sh.setFrozenColumns(2);
  sh.getRange('A3:O54').setBorder(true,true,true,true,true,true,'#cccccc',SpreadsheetApp.BorderStyle.SOLID);

  // Condicional: células zeradas ficam mais claras
  const rules = sh.getConditionalFormatRules();
  rules.push(
    SpreadsheetApp.newConditionalFormatRule()
      .whenNumberEqualTo(0).setFontColor('#cccccc')
      .setRanges([sh.getRange('C4:O53')]).build()
  );
  sh.setConditionalFormatRules(rules);
}

// ================================================================
// ABA: ALERTAS
// ================================================================
function _criarAbaAlertas(ss) {
  const sh = ss.insertSheet('⚠️ ALERTAS');

  sh.getRange('A1:F1').merge().setValue('⚠️ CENTRAL DE ALERTAS — Atualizado automaticamente')
    .setBackground('#c0392b').setFontColor('#ffffff').setFontSize(14).setFontWeight('bold')
    .setHorizontalAlignment('center').setVerticalAlignment('middle');
  sh.setRowHeight(1, 40);

  sh.getRange('A2:F2').merge()
    .setValue('Esta aba identifica automaticamente situações que precisam de atenção imediata.')
    .setBackground('#fce4e4').setFontColor('#c0392b').setFontSize(10).setHorizontalAlignment('center');

  // Bloco 1: Contratos vencendo em 30 dias
  sh.getRange('A4').setValue('🟠 CONTRATOS VENCENDO NOS PRÓXIMOS 30 DIAS')
    .setFontWeight('bold').setFontSize(12).setBackground('#fff3cd');
  sh.getRange('A4:F4').setBackground('#fff3cd');

  const h1 = ['Nº Contrato','Unidade','Fornecedor','Data Fim','Dias Restantes','Status'];
  sh.getRange(5, 1, 1, h1.length).setValues([h1])
    .setBackground('#856404').setFontColor('#ffffff').setFontWeight('bold').setHorizontalAlignment('center');

  for (let r = 6; r <= 25; r++) {
    const idx = r - 5;
    sh.getRange(r, 1).setFormula(
      `=IFERROR(INDEX(FILTER('📋 CONTRATOS'!A$4:A$103,('📋 CONTRATOS'!F$4:F$103-TODAY()>=0)*('📋 CONTRATOS'!F$4:F$103-TODAY()<=30)*('📋 CONTRATOS'!A$4:A$103<>"")),${idx}),"")`
    );
    sh.getRange(r, 2).setFormula(
      `=IFERROR(INDEX(FILTER('📋 CONTRATOS'!B$4:B$103,('📋 CONTRATOS'!F$4:F$103-TODAY()>=0)*('📋 CONTRATOS'!F$4:F$103-TODAY()<=30)*('📋 CONTRATOS'!A$4:A$103<>"")),${idx}),"")`
    );
    sh.getRange(r, 3).setFormula(
      `=IFERROR(INDEX(FILTER('📋 CONTRATOS'!C$4:C$103,('📋 CONTRATOS'!F$4:F$103-TODAY()>=0)*('📋 CONTRATOS'!F$4:F$103-TODAY()<=30)*('📋 CONTRATOS'!A$4:A$103<>"")),${idx}),"")`
    );
    sh.getRange(r, 4).setFormula(
      `=IFERROR(INDEX(FILTER('📋 CONTRATOS'!F$4:F$103,('📋 CONTRATOS'!F$4:F$103-TODAY()>=0)*('📋 CONTRATOS'!F$4:F$103-TODAY()<=30)*('📋 CONTRATOS'!A$4:A$103<>"")),${idx}),"")`
    );
    sh.getRange(r, 5).setFormula(`=IF(A${r}="","",DAYS(D${r},TODAY())&" dias")`);
    sh.getRange(r, 6).setFormula(`=IF(A${r}="","","🟠 Vencendo em breve")`);
  }
  sh.getRange('D6:D25').setNumberFormat('dd/mm/yyyy');

  // Bloco 2: Contratos com saldo crítico (<= 10%)
  sh.getRange('A27').setValue('🔴 CONTRATOS COM SALDO CRÍTICO (≤ 10% do valor)')
    .setFontWeight('bold').setFontSize(12).setBackground('#fce4e4');
  sh.getRange('A27:F27').setBackground('#fce4e4');

  const h2 = ['Nº Contrato','Unidade','Fornecedor','Valor Total','Saldo Restante','% Consumido'];
  sh.getRange(28, 1, 1, h2.length).setValues([h2])
    .setBackground('#c0392b').setFontColor('#ffffff').setFontWeight('bold').setHorizontalAlignment('center');

  for (let r = 29; r <= 48; r++) {
    const idx = r - 28;
    sh.getRange(r, 1).setFormula(
      `=IFERROR(INDEX(FILTER('📋 CONTRATOS'!A$4:A$103,('📋 CONTRATOS'!K$4:K$103>=0.9)*('📋 CONTRATOS'!A$4:A$103<>"")),${idx}),"")`
    );
    sh.getRange(r, 2).setFormula(
      `=IFERROR(INDEX(FILTER('📋 CONTRATOS'!B$4:B$103,('📋 CONTRATOS'!K$4:K$103>=0.9)*('📋 CONTRATOS'!A$4:A$103<>"")),${idx}),"")`
    );
    sh.getRange(r, 3).setFormula(
      `=IFERROR(INDEX(FILTER('📋 CONTRATOS'!C$4:C$103,('📋 CONTRATOS'!K$4:K$103>=0.9)*('📋 CONTRATOS'!A$4:A$103<>"")),${idx}),"")`
    );
    sh.getRange(r, 4).setFormula(
      `=IFERROR(INDEX(FILTER('📋 CONTRATOS'!G$4:G$103,('📋 CONTRATOS'!K$4:K$103>=0.9)*('📋 CONTRATOS'!A$4:A$103<>"")),${idx}),"")`
    );
    sh.getRange(r, 5).setFormula(
      `=IFERROR(INDEX(FILTER('📋 CONTRATOS'!J$4:J$103,('📋 CONTRATOS'!K$4:K$103>=0.9)*('📋 CONTRATOS'!A$4:A$103<>"")),${idx}),"")`
    );
    sh.getRange(r, 6).setFormula(`=IF(A${r}="","",TEXT(1-IFERROR(E${r}/D${r},0),"0.0%")&" consumido")`);
  }
  sh.getRange('D29:E48').setNumberFormat('R$ #,##0.00');

  // Bloco 3: NFs não conferidas
  sh.getRange('A50').setValue('📋 NOTAS FISCAIS NÃO CONFERIDAS')
    .setFontWeight('bold').setFontSize(12).setBackground('#e8f4f8');
  sh.getRange('A50:F50').setBackground('#e8f4f8');

  const h3 = ['Nº NF','Nº Contrato','Unidade','Fornecedor','Valor','Status'];
  sh.getRange(51, 1, 1, h3.length).setValues([h3])
    .setBackground('#1a5a7a').setFontColor('#ffffff').setFontWeight('bold').setHorizontalAlignment('center');

  for (let r = 52; r <= 71; r++) {
    const idx = r - 51;
    sh.getRange(r, 1).setFormula(
      `=IFERROR(INDEX(FILTER('🧾 NOTAS_FISCAIS'!A$3:A$1002,('🧾 NOTAS_FISCAIS'!J$3:J$1002="❌ Não")*('🧾 NOTAS_FISCAIS'!A$3:A$1002<>"")),${idx}),"")`
    );
    sh.getRange(r, 2).setFormula(
      `=IFERROR(INDEX(FILTER('🧾 NOTAS_FISCAIS'!B$3:B$1002,('🧾 NOTAS_FISCAIS'!J$3:J$1002="❌ Não")*('🧾 NOTAS_FISCAIS'!A$3:A$1002<>"")),${idx}),"")`
    );
    sh.getRange(r, 3).setFormula(
      `=IFERROR(INDEX(FILTER('🧾 NOTAS_FISCAIS'!C$3:C$1002,('🧾 NOTAS_FISCAIS'!J$3:J$1002="❌ Não")*('🧾 NOTAS_FISCAIS'!A$3:A$1002<>"")),${idx}),"")`
    );
    sh.getRange(r, 4).setFormula(
      `=IFERROR(INDEX(FILTER('🧾 NOTAS_FISCAIS'!D$3:D$1002,('🧾 NOTAS_FISCAIS'!J$3:J$1002="❌ Não")*('🧾 NOTAS_FISCAIS'!A$3:A$1002<>"")),${idx}),"")`
    );
    sh.getRange(r, 5).setFormula(
      `=IFERROR(INDEX(FILTER('🧾 NOTAS_FISCAIS'!H$3:H$1002,('🧾 NOTAS_FISCAIS'!J$3:J$1002="❌ Não")*('🧾 NOTAS_FISCAIS'!A$3:A$1002<>"")),${idx}),"")`
    );
    sh.getRange(r, 6).setFormula(`=IF(A${r}="","","📋 Aguardando conferência")`);
  }
  sh.getRange('E52:E71').setNumberFormat('R$ #,##0.00');

  const widths = [120,120,140,180,130,180];
  widths.forEach((w,i) => sh.setColumnWidth(i+1, w));
  sh.setFrozenRows(1);
}

// ================================================================
// ABA: PAINEL (Dashboard)
// ================================================================
function _criarAbaPainel(ss) {
  const sh = ss.insertSheet('📊 PAINEL');

  // Cabeçalho
  sh.getRange('A1:L1').merge()
    .setValue('📊 PAINEL DE GESTÃO — CONTRATOS DE HORTIFRUTI | 3º CRPM — PARANÁ')
    .setBackground('#1a3a5c').setFontColor('#ffffff').setFontSize(16).setFontWeight('bold')
    .setHorizontalAlignment('center').setVerticalAlignment('middle');
  sh.setRowHeight(1, 50);

  // Linha de data
  sh.getRange('A2:L2').merge()
    .setFormula('="Atualizado em: "&TEXT(NOW(),"dd/mm/yyyy hh:mm")&"   |   Ano: "&YEAR(TODAY())')
    .setBackground('#2c3e50').setFontColor('#bdc3c7').setFontSize(10).setHorizontalAlignment('center');
  sh.setRowHeight(2, 24);

  sh.setRowHeight(3, 10);

  // === KPIs (linha 4-9) ===
  const kpis = [
    ['A4:C9', 'TOTAL DE CONTRATOS ATIVOS',
     '=COUNTIF(\'📋 CONTRATOS\'!L4:L103,"🟢 NORMAL")+COUNTIF(\'📋 CONTRATOS\'!L4:L103,"🟠 SALDO BAIXO")+COUNTIF(\'📋 CONTRATOS\'!L4:L103,"🟠 VENCENDO")+COUNTIF(\'📋 CONTRATOS\'!L4:L103,"🔴 SALDO CRÍTICO")',
     '#1a7a4a'],
    ['D4:F9', 'VALOR TOTAL CONTRATADO',
     '=TEXT(SUM(\'📋 CONTRATOS\'!G4:G103),"R$ #,##0.00")',
     '#1a3a5c'],
    ['G4:I9', 'TOTAL CONSUMIDO',
     '=TEXT(SUM(\'📋 CONTRATOS\'!I4:I103),"R$ #,##0.00")',
     '#7a4a1a'],
    ['J4:L9', 'SALDO TOTAL DISPONÍVEL',
     '=TEXT(SUM(\'📋 CONTRATOS\'!J4:J103),"R$ #,##0.00")',
     '#5a1a7a'],
  ];

  kpis.forEach(([range, label, formula, bg]) => {
    sh.getRange(range).merge().setBackground(bg).setBorder(false,false,false,false,false,false);
    const rows = range.match(/\d+/g);
    const startRow = parseInt(rows[0]);
    const r1 = range.split(':')[0].replace(/\d/,'');
    // Título do KPI
    sh.getRange(`${r1}${startRow}`).setValue(label)
      .setFontColor('#ffffff').setFontSize(9).setFontWeight('bold').setHorizontalAlignment('center');
    // Valor do KPI
    sh.getRange(`${r1}${startRow+2}`).setFormula(formula)
      .setFontColor('#ffffff').setFontSize(22).setFontWeight('bold').setHorizontalAlignment('center').setVerticalAlignment('middle');
    sh.setRowHeight(startRow+2, 40);
  });

  sh.setRowHeight(10, 10);

  // === Tabela resumo por unidade ===
  sh.getRange('A11:F11').merge().setValue('RESUMO POR UNIDADE')
    .setBackground('#2c3e50').setFontColor('#ffffff').setFontWeight('bold').setFontSize(12)
    .setHorizontalAlignment('center').setVerticalAlignment('middle');
  sh.setRowHeight(11, 30);

  const hUnid = ['Unidade','Qtd Contratos','Valor Total','Valor Consumido','Saldo','% Médio'];
  sh.getRange(12, 1, 1, hUnid.length).setValues([hUnid])
    .setBackground('#34495e').setFontColor('#ffffff').setFontWeight('bold').setHorizontalAlignment('center');

  // Extrai unidades únicas e calcula
  for (let r = 13; r <= 32; r++) {
    const idx = r - 12;
    sh.getRange(r, 1).setFormula(
      `=IFERROR(INDEX(UNIQUE(FILTER('📋 CONTRATOS'!B$4:B$103,'📋 CONTRATOS'!B$4:B$103<>"")),${idx}),"")`
    );
    sh.getRange(r, 2).setFormula(`=IF(A${r}="","",COUNTIF('📋 CONTRATOS'!B$4:B$103,A${r}))`);
    sh.getRange(r, 3).setFormula(`=IF(A${r}="","",SUMIF('📋 CONTRATOS'!B$4:B$103,A${r},'📋 CONTRATOS'!G$4:G$103))`);
    sh.getRange(r, 4).setFormula(`=IF(A${r}="","",SUMIF('📋 CONTRATOS'!B$4:B$103,A${r},'📋 CONTRATOS'!I$4:I$103))`);
    sh.getRange(r, 5).setFormula(`=IF(A${r}="","",SUMIF('📋 CONTRATOS'!B$4:B$103,A${r},'📋 CONTRATOS'!J$4:J$103))`);
    sh.getRange(r, 6).setFormula(`=IF(A${r}="","",(D${r}/C${r}))`);
  }
  sh.getRange('C13:E32').setNumberFormat('R$ #,##0.00');
  sh.getRange('F13:F32').setNumberFormat('0.0%');

  // Condicional % médio
  const rules = sh.getConditionalFormatRules();
  rules.push(
    SpreadsheetApp.newConditionalFormatRule()
      .whenNumberGreaterThanOrEqualTo(0.9).setBackground('#fce4e4').setFontColor('#c0392b')
      .setRanges([sh.getRange('F13:F32')]).build()
  );
  rules.push(
    SpreadsheetApp.newConditionalFormatRule()
      .whenNumberBetween(0.8, 0.9).setBackground('#fff3cd').setFontColor('#856404')
      .setRanges([sh.getRange('F13:F32')]).build()
  );
  sh.setConditionalFormatRules(rules);

  sh.setRowHeight(33, 10);

  // === Alertas rápidos ===
  sh.getRange('A34:F34').merge().setValue('⚠️ ALERTAS RÁPIDOS')
    .setBackground('#c0392b').setFontColor('#ffffff').setFontWeight('bold').setFontSize(12)
    .setHorizontalAlignment('center').setVerticalAlignment('middle');
  sh.setRowHeight(34, 30);

  sh.getRange('A35').setFormula('="🔴 Contratos VENCIDOS: "&COUNTIF(\'📋 CONTRATOS\'!L4:L103,"🔴 VENCIDO")')
    .setFontSize(11).setFontWeight('bold').setFontColor('#c0392b');
  sh.getRange('B35').setFormula('="🟠 Vencendo em 30 dias: "&COUNTIF(\'📋 CONTRATOS\'!L4:L103,"🟠 VENCENDO")')
    .setFontSize(11).setFontWeight('bold').setFontColor('#856404');
  sh.getRange('C35').setFormula('="🔴 Saldo crítico: "&COUNTIF(\'📋 CONTRATOS\'!L4:L103,"🔴 SALDO CRÍTICO")')
    .setFontSize(11).setFontWeight('bold').setFontColor('#c0392b');
  sh.getRange('D35').setFormula('="🟠 Saldo baixo: "&COUNTIF(\'📋 CONTRATOS\'!L4:L103,"🟠 SALDO BAIXO")')
    .setFontSize(11).setFontWeight('bold').setFontColor('#856404');
  sh.getRange('E35').setFormula('="📋 NFs não conferidas: "&COUNTIF(\'🧾 NOTAS_FISCAIS\'!J3:J1002,"❌ Não")')
    .setFontSize(11).setFontWeight('bold').setFontColor('#1a5a7a');

  sh.setRowHeight(35, 28);
  sh.getRange('A35:E35').setBackground('#fff8f8');

  // Larguras
  for (let c = 1; c <= 12; c++) sh.setColumnWidth(c, 150);
  sh.setFrozenRows(2);

  // Bordas nas tabelas
  sh.getRange('A12:F32').setBorder(true,true,true,true,true,true,'#cccccc',SpreadsheetApp.BorderStyle.SOLID);
}

// Utilitário: número de coluna → letra
function _col(n) {
  let s = '';
  while (n > 0) { s = String.fromCharCode(64 + (n % 26 || 26)) + s; n = Math.floor((n - 1) / 26); }
  return s;
}
