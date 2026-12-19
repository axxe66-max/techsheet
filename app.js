document.addEventListener('DOMContentLoaded', () => {
  const input = document.getElementById('eanInput');
  const countLabel = document.getElementById('countLabel');
  const generateBtn = document.getElementById('generateBtn');
  const downloadBtn = document.getElementById('downloadBtn');
  const results = document.getElementById('results');
  const emptyState = document.getElementById('emptyState');
  const status = document.getElementById('status');

  if (!input || !countLabel || !generateBtn || !downloadBtn || !results || !emptyState || !status) {
    console.error('TechSheet: un élément HTML requis est introuvable.');
    return;
  }

  const products = [];
  const families = [
    ['multimedia', 'Multimedia'],
    ['bazar-permanent', 'Bazar permanent'],
    ['bazar-saisonnier', 'Bazar saisonnier'],
    ['culture', 'Culture'],
    ['autre', 'Autre']
  ];

  function setStatus(message, error = false) {
    status.textContent = message;
    status.style.color = error ? '#b54d4d' : '#68788e';
  }

  function getCodes() {
    return [...new Set(input.value.split(/[\s,;]+/).map(code => code.trim()).filter(Boolean))];
  }

  function isValidEan13(code) {
    if (!/^\d{13}$/.test(code)) return false;
    const sum = code.slice(0, 12).split('').reduce((total, digit, index) => {
      return total + Number(digit) * (index % 2 === 0 ? 1 : 3);
    }, 0);
    return (10 - (sum % 10)) % 10 === Number(code[12]);
  }

  function updateCount() {
    const count = getCodes().length;
    countLabel.textContent = count + (count > 1 ? ' codes' : ' code');
  }

  function addText(parent, tag, className, value) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    el.textContent = value;
    parent.append(el);
    return el;
  }

  function createField(labelText, value, placeholder, onInput) {
    const wrapper = document.createElement('div');
    const label = document.createElement('label');
    label.textContent = labelText;
    const field = document.createElement('input');
    field.type = 'text';
    field.value = value || '';
    field.placeholder = placeholder || '';
    field.maxLength = 100;
    field.addEventListener('input', () => onInput(field.value));
    wrapper.append(label, field);
    return wrapper;
  }

  function renderProducts() {
    results.replaceChildren();
    emptyState.hidden = products.length > 0;
    downloadBtn.disabled = products.length === 0;

    products.forEach((product, index) => {
      const card = document.createElement('article');
      card.className = 'product-card';

      const head = document.createElement('div');
      head.className = 'product-card-head';
      const ean = addText(head, 'span', 'product-ean', product.ean);
      const remove = addText(head, 'button', 'remove-btn', '×');
      remove.type = 'button';
      remove.setAttribute('aria-label', 'Supprimer le produit ' + product.ean);
      remove.addEventListener('click', () => {
        products.splice(index, 1);
        renderProducts();
        setStatus('Produit supprimé.');
      });
      card.append(head);

      if (product.image) {
        const image = document.createElement('img');
        image.className = 'product-image';
        image.src = product.image;
        image.alt = product.name || 'Photo du produit';
        image.loading = 'lazy';
        image.onerror = () => image.remove();
        card.append(image);
      }

      if (product.loading) {
        addText(card, 'p', 'lookup-note', 'Recherche du produit à partir de son EAN…');
      } else if (product.lookupError) {
        addText(card, 'p', 'lookup-note lookup-error', product.lookupError);
      } else if (product.found) {
        addText(card, 'p', 'lookup-note lookup-success', 'Produit identifié automatiquement');
      }
      if (product.catalog) {
        const catalogMessage = product.catalog.ok
          ? 'Enregistré dans le catalogue commun'
          : 'Non enregistré dans le catalogue commun (' + product.catalog.reason + ')';
        addText(card, 'p', product.catalog.ok ? 'lookup-note lookup-success' : 'lookup-note lookup-error', catalogMessage);
      }

      card.append(createField('DÉSIGNATION DU PRODUIT', product.name, 'Nom commercial du produit', value => product.name = value));

      const row = document.createElement('div');
      row.className = 'field-row';
      const familyWrap = document.createElement('div');
      const familyLabel = document.createElement('label');
      familyLabel.textContent = 'FAMILLE';
      const familySelect = document.createElement('select');
      families.forEach(([value, labelText]) => {
        const option = document.createElement('option');
        option.value = value;
        option.textContent = labelText;
        familySelect.append(option);
      });
      familySelect.value = product.family || 'autre';
      familySelect.addEventListener('change', () => product.family = familySelect.value);
      familyWrap.append(familyLabel, familySelect);
      row.append(familyWrap, createField('GARANTIE', product.warranty, 'Ex. : 2 ans', value => product.warranty = value));
      card.append(row);

      const specLabel = document.createElement('label');
      specLabel.textContent = 'CARACTÉRISTIQUES (UNE PAR LIGNE)';
      const specArea = document.createElement('textarea');
      specArea.placeholder = 'Ex. : Puissance : 1 200 W\nConnectivité : Bluetooth\nCompatibilité : iOS et Android';
      specArea.value = product.specs || '';
      specArea.addEventListener('input', () => product.specs = specArea.value);
      card.append(specLabel, specArea);

      if (product.sources && product.sources.length) {
        const sourceRow = document.createElement('div');
        sourceRow.className = 'source-links';
        const sourceLabel = addText(sourceRow, 'span', '', 'Sources : ');
        product.sources.forEach((source, sourceIndex) => {
          if (sourceIndex) sourceRow.append(document.createTextNode(' · '));
          const link = document.createElement('a');
          link.href = source.url;
          link.target = '_blank';
          link.rel = 'noopener noreferrer';
          link.textContent = source.label;
          sourceRow.append(link);
        });
        card.append(sourceRow);
      } else if (product.notice) {
        addText(card, 'p', 'lookup-note', product.notice);
      }

      results.append(card);
    });
  }

  async function lookupProduct(product) {
    product.loading = true;
    renderProducts();
    try {
      const response = await fetch('/api/product?ean=' + encodeURIComponent(product.ean), {
        headers: { 'Accept': 'application/json' },
        cache: 'no-store'
      });
      const data = await response.json();
      if (!response.ok || !data.found) {
        product.lookupError = data.error || 'Produit non trouvé dans la base consultée. Vous pouvez renseigner la fiche manuellement.';
        product.loading = false;
        renderProducts();
        return false;
      }
      product.name = data.name || product.name;
      product.brand = data.brand || '';
      product.family = data.family || 'autre';
      product.warranty = data.warranty || '';
      product.image = data.image || '';
      product.specs = Array.isArray(data.specs)
        ? data.specs.map(spec => spec.label + ' : ' + spec.value).join('\n')
        : '';
      product.sources = Array.isArray(data.sources) ? data.sources : [];
      product.notice = data.notice || '';
      product.found = true;
      product.catalog = data.catalog || null;
      product.loading = false;
      renderProducts();
      return true;
    } catch (error) {
      console.error('TechSheet - recherche EAN :', error);
      product.loading = false;
      product.lookupError = 'La recherche automatique est indisponible. Vérifiez votre connexion ou complétez la fiche manuellement.';
      renderProducts();
      return false;
    }
  }

  async function addProducts() {
    const codes = getCodes();
    if (!codes.length) {
      setStatus('Saisissez un code EAN-13, puis cliquez sur « Préparer les fiches ».', true);
      input.focus();
      return;
    }
    const invalid = codes.filter(code => !isValidEan13(code));
    if (invalid.length) {
      setStatus('Code EAN-13 invalide : ' + invalid.join(', ') + '. Vérifiez les 13 chiffres.', true);
      return;
    }

    const existing = new Set(products.map(product => product.ean));
    const added = codes.filter(code => !existing.has(code)).map(ean => ({
      ean, name: '', family: 'autre', warranty: '', specs: '', loading: true
    }));
    if (!added.length) {
      setStatus('Ces codes EAN sont déjà présents dans la liste.');
      return;
    }
    products.push(...added);
    input.value = '';
    updateCount();
    renderProducts();
    setStatus('Recherche automatique de ' + added.length + ' produit(s)…');

    const outcomes = await Promise.all(added.map(product => lookupProduct(product)));
    const found = outcomes.filter(Boolean).length;
    const notFound = outcomes.length - found;
    if (found && !notFound) setStatus(found + ' produit(s) identifié(s). Vérifiez les informations et téléchargez le PDF.');
    else if (found) setStatus(found + ' produit(s) identifié(s), ' + notFound + ' non trouvé(s).');
    else setStatus('Aucun produit identifié automatiquement. Les fiches restent modifiables manuellement.', true);
  }

  function parseSpecs(text) {
    return (text || '').split('\n').map(line => line.trim()).filter(Boolean).slice(0, 6).map(line => {
      const match = line.match(/^([^:：]{1,24})\s*[:：]\s*(.+)$/);
      return match ? { label: match[1].trim(), value: match[2].trim() } : { label: 'DÉTAIL', value: line };
    });
  }

  function addWrappedText(doc, text, x, y, maxWidth, fontSize, maxLines = 2) {
    doc.setFontSize(fontSize);
    const lines = doc.splitTextToSize(String(text || ''), maxWidth).slice(0, maxLines);
    doc.text(lines, x, y);
  }

  function drawProductPage(doc, product, index) {
    const pageW = 105;
    const margin = 8;
    const familyName = (families.find(item => item[0] === product.family) || families[4])[1];
    const specs = parseSpecs(product.specs);
    doc.setFillColor(16, 35, 63);
    doc.rect(0, 0, pageW, 13, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('TECHSHEET', margin, 8.5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.text('FICHE PRODUIT', pageW - margin, 8.5, { align: 'right' });

    doc.setTextColor(24, 39, 59);
    doc.setFont('helvetica', 'bold');
    addWrappedText(doc, product.name.trim() || 'Désignation à renseigner', margin, 25, pageW - margin * 2, 14, 2);

    doc.setFillColor(235, 242, 250);
    doc.roundedRect(margin, 37, 39, 7, 2, 2, 'F');
    doc.setTextColor(54, 94, 143);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.text(familyName.toUpperCase(), margin + 3, 41.6);
    doc.setDrawColor(218, 227, 238);
    doc.line(margin, 49, pageW - margin, 49);

    doc.setTextColor(49, 68, 91);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.text('CARACTÉRISTIQUES', margin, 56);
    const colGap = 4;
    const colW = (pageW - margin * 2 - colGap) / 2;
    const rowH = 16;
    for (let i = 0; i < 6; i++) {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = margin + col * (colW + colGap);
      const y = 60 + row * (rowH + 3);
      doc.setFillColor(242, 246, 251);
      doc.roundedRect(x, y, colW, rowH, 1.5, 1.5, 'F');
      if (specs[i]) {
        doc.setTextColor(91, 112, 137);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(5.8);
        doc.text(specs[i].label.toUpperCase(), x + 3, y + 5);
        doc.setTextColor(25, 43, 66);
        doc.setFont('helvetica', 'normal');
        addWrappedText(doc, specs[i].value, x + 3, y + 10, colW - 6, 7.2, 2);
      } else {
        doc.setTextColor(142, 153, 167);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(5.4);
        doc.text('À COMPLÉTER', x + 3, y + 9);
      }
    }

    doc.setFillColor(247, 249, 252);
    doc.roundedRect(margin, 118, pageW - margin * 2, 9, 1.5, 1.5, 'F');
    doc.setTextColor(69, 87, 109);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6);
    doc.text('GARANTIE', margin + 3, 123.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(35, 52, 74);
    doc.setFontSize(7);
    doc.text(product.warranty.trim() || 'Voir conditions du fabricant', margin + 24, 123.5);

    const canvas = document.createElement('canvas');
    window.JsBarcode(canvas, product.ean, {
      format: 'EAN13', width: 2, height: 38, displayValue: false, margin: 0,
      lineColor: '#14263d', background: '#ffffff'
    });
    doc.addImage(canvas.toDataURL('image/png'), 'PNG', margin, 130, 39, 9);
    doc.setTextColor(35, 52, 74);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.text(product.ean, margin, 144);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(135, 147, 162);
    doc.setFontSize(5.5);
    doc.text('FICHE ' + String(index + 1).padStart(2, '0'), pageW - margin, 144, { align: 'right' });
  }

  function downloadPdf() {
    try {
      if (!products.length) {
        setStatus('Ajoutez au moins une fiche avant de télécharger le PDF.', true);
        return;
      }
      if (!window.jspdf || !window.jspdf.jsPDF || !window.JsBarcode) {
        setStatus('Les modules PDF ne sont pas chargés. Vérifiez votre connexion puis rechargez la page.', true);
        return;
      }
      const doc = new window.jspdf.jsPDF({ orientation: 'portrait', unit: 'mm', format: [105, 148], compress: true });
      products.forEach((product, index) => {
        if (index > 0) doc.addPage([105, 148], 'portrait');
        drawProductPage(doc, product, index);
      });
      doc.save('TechSheet-fiches-A6.pdf');
      setStatus(products.length + ' fiche(s) exportée(s) dans un PDF A6.');
    } catch (error) {
      console.error('TechSheet - erreur PDF :', error);
      setStatus('La création du PDF a échoué. Rechargez la page et réessayez.', true);
    }
  }

  input.addEventListener('input', updateCount);
  generateBtn.addEventListener('click', addProducts);
  downloadBtn.addEventListener('click', downloadPdf);
  updateCount();
  renderProducts();
  setStatus('Application prête. Saisissez un EAN-13 puis cliquez sur « Préparer les fiches ».');
});
