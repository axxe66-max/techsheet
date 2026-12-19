document.addEventListener('DOMContentLoaded', () => {
  const input = document.getElementById('eanInput');
  const countLabel = document.getElementById('countLabel');
  const generateBtn = document.getElementById('generateBtn');
  const downloadBtn = document.getElementById('downloadBtn');
  const results = document.getElementById('results');
  const emptyState = document.getElementById('emptyState');
  const status = document.getElementById('status');
  const paperFormat = document.getElementById('paperFormat');
  const formatTag = document.getElementById('formatTag');

  if (!input || !countLabel || !generateBtn || !downloadBtn || !results || !emptyState || !status || !paperFormat || !formatTag) {
    console.error('TechSheet: un élément HTML requis est introuvable.');
    return;
  }

  const products = [];
  const paperSizes = {
    A6: { width: 105, height: 148, label: 'A6 · 105 × 148 mm' },
    A5: { width: 148, height: 210, label: 'A5 · 148 × 210 mm' },
    A4: { width: 210, height: 297, label: 'A4 · 210 × 297 mm' }
  };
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

  function updateFormatPresentation() {
    const selected = paperSizes[paperFormat.value] || paperSizes.A6;
    formatTag.textContent = selected.label;
    setStatus('Le PDF contiendra une page par produit au format ' + paperFormat.value + '.');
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

  function formatIndexInput(value) {
    if (value === null || value === undefined || value === '') return '';
    const raw = typeof value === 'object' ? (value.score ?? value.value ?? '') : value;
    return String(raw).replace('.', ',');
  }

  function parseIndexInput(value) {
    const match = String(value || '').replace(',', '.').match(/(?:^|[^0-9])([0-9]{1,2}(?:\.[0-9]+)?)/);
    if (!match) return null;
    const number = Number(match[1]);
    return Number.isFinite(number) && number >= 0 && number <= 10 ? number : null;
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
      card.append(createField('MARQUE', product.brand, 'Ex. : Samsung, Philips, Hisense', value => product.brand = value));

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

      const indexRow = document.createElement('div');
      indexRow.className = 'field-row';
      indexRow.append(
        createField('INDICE DE DURABILITÉ /10', formatIndexInput(product.durabilityIndex), 'Ex. : 7,6', value => product.durabilityIndex = parseIndexInput(value)),
        createField('INDICE DE RÉPARABILITÉ /10', formatIndexInput(product.repairabilityIndex), 'Ex. : 8,2', value => product.repairabilityIndex = parseIndexInput(value))
      );
      card.append(indexRow);

      const energyRow = document.createElement('div');
      energyRow.className = 'field-row';
      energyRow.append(
        createField('CLASSE ÉNERGÉTIQUE', product.energyClass, 'A à G', value => product.energyClass = value.trim().toUpperCase()),
        createField('CONSOMMATION ÉNERGÉTIQUE', product.energyConsumption, 'Ex. : 112 kWh/1000h', value => product.energyConsumption = value)
      );
      card.append(energyRow);

      const repairabilityRow = document.createElement('div');
      repairabilityRow.className = 'field-row';
      repairabilityRow.append(
        createField('CLASSE DE RÉPARABILITÉ UE', product.repairabilityClass, 'A à E', value => product.repairabilityClass = value.trim().toUpperCase()),
        createField('PIÈCES DÉTACHÉES', product.sparePartsDuration, 'Ex. : 7 ans', value => product.sparePartsDuration = value)
      );
      card.append(repairabilityRow);

      addText(card, 'p', 'edit-note', 'Vous pouvez corriger les informations ci-dessous avant export. Vos modifications seront reprises dans le PDF et ne changeront pas le catalogue commun.');

      const specLabel = document.createElement('label');
      specLabel.textContent = 'CARACTÉRISTIQUES TECHNIQUES — MODIFIABLES (UNE PAR LIGNE)';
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
        if (product.energyLabelUrl) {
          const labelLink = document.createElement('a');
          labelLink.href = product.energyLabelUrl;
          labelLink.target = '_blank';
          labelLink.rel = 'noopener noreferrer';
          labelLink.textContent = 'Étiquette énergie';
          sourceRow.append(document.createTextNode(' · '), labelLink);
        }
        card.append(sourceRow);
      } else if (product.energyLabelUrl) {
        const sourceRow = document.createElement('div');
        sourceRow.className = 'source-links';
        const labelLink = document.createElement('a');
        labelLink.href = product.energyLabelUrl;
        labelLink.target = '_blank';
        labelLink.rel = 'noopener noreferrer';
        labelLink.textContent = 'Voir l’étiquette énergie';
        sourceRow.append(labelLink);
        card.append(sourceRow);
      }
      if (product.notice) addText(card, 'p', 'lookup-note', product.notice);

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
      product.durabilityIndex = data.durabilityIndex ?? null;
      product.repairabilityIndex = data.repairabilityIndex ?? null;
      product.repairabilityClass = data.repairabilityClass || '';
      product.energyClass = data.energyClass || '';
      product.energyConsumption = data.energyConsumption || '';
      product.energyLabelUrl = data.energyLabelUrl || '';
      product.sparePartsDuration = data.sparePartsDuration || '';
      product.specs = Array.isArray(data.specs)
        ? data.specs.map(spec => spec.label + ' : ' + spec.value).join('\n')
        : '';
      if (!product.specs.trim()) {
        product.notice = 'Produit identifié, mais aucune caractéristique technique fiable n’a été récupérée. Complétez la fiche avant de créer le PDF.';
      }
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

  function scoreColor(score) {
    if (score >= 8.5) return [38, 135, 80];
    if (score >= 7) return [111, 168, 71];
    if (score >= 5) return [220, 184, 45];
    if (score >= 3) return [231, 139, 43];
    return [196, 74, 62];
  }

  function energyColor(letter) {
    const colors = {
      A: [0, 132, 61], B: [80, 170, 35], C: [180, 203, 0],
      D: [248, 210, 0], E: [245, 160, 0], F: [232, 105, 0], G: [210, 35, 40]
    };
    return colors[String(letter || '').toUpperCase()] || [120, 132, 146];
  }

  function drawEnvironmentalCard(doc, x, y, width, label, value, type, detail = '') {
    doc.setFillColor(247, 249, 252);
    doc.setDrawColor(225, 232, 240);
    doc.roundedRect(x, y, width, 11.5, 1.2, 1.2, 'FD');
    doc.setTextColor(93, 110, 131);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(4.4);
    doc.text(label.toUpperCase(), x + 1.8, y + 3);

    if (type === 'energy') {
      const color = energyColor(value);
      doc.setFillColor(...color);
      doc.roundedRect(x + 1.8, y + 4.1, 6, 5.6, 0.8, 0.8, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(8);
      doc.text(String(value || '?'), x + 4.8, y + 8.2, { align: 'center' });
      if (detail) {
        doc.setTextColor(57, 72, 91);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(4.0);
        addWrappedText(doc, detail, x + 9, y + 6.4, width - 10.5, 4.2, 2);
      }
    } else {
      const score = parseIndexInput(value);
      const color = score === null ? [120, 132, 146] : scoreColor(score);
      doc.setTextColor(...color);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      const display = score === null ? String(value || '—') : score.toFixed(1).replace('.', ',') + '/10';
      doc.text(display, x + 1.8, y + 9.1);
      doc.setDrawColor(...color);
      doc.setLineWidth(0.7);
      doc.line(x + 1.8, y + 10.2, x + width - 1.8, y + 10.2);
      doc.setLineWidth(0.2);
      if (detail) {
        doc.setTextColor(93, 110, 131);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(3.8);
        doc.text(detail, x + width - 1.8, y + 9.0, { align: 'right' });
      }
    }
  }

  async function loadProductImage(imageUrl) {
    if (!imageUrl) return null;
    let objectUrl = '';
    try {
      const response = await fetch('/api/image?url=' + encodeURIComponent(imageUrl), { cache: 'force-cache' });
      if (!response.ok) return null;
      const blob = await response.blob();
      objectUrl = URL.createObjectURL(blob);
      const image = new Image();
      const loaded = await new Promise((resolve, reject) => {
        image.onload = () => resolve(true);
        image.onerror = reject;
        image.src = objectUrl;
      });
      if (!loaded || !image.naturalWidth || !image.naturalHeight) return null;

      // Convert all supported browser image types to PNG for reliable jsPDF embedding.
      const canvas = document.createElement('canvas');
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const context = canvas.getContext('2d');
      if (!context) return null;
      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0);
      return {
        data: canvas.toDataURL('image/png'),
        format: 'PNG',
        width: canvas.width,
        height: canvas.height
      };
    } catch (error) {
      console.warn('Image produit non intégrée au PDF :', error);
      return null;
    } finally {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    }
  }

  function createScaledPdfDocument(doc, scale) {
    return new Proxy(doc, {
      get(target, property) {
        if (property === 'rect') {
          return (x, y, width, height, style) => target.rect(x * scale, y * scale, width * scale, height * scale, style);
        }
        if (property === 'roundedRect') {
          return (x, y, width, height, rx, ry, style) => target.roundedRect(
            x * scale, y * scale, width * scale, height * scale, rx * scale, ry * scale, style
          );
        }
        if (property === 'line') {
          return (x1, y1, x2, y2) => target.line(x1 * scale, y1 * scale, x2 * scale, y2 * scale);
        }
        if (property === 'text') {
          return (text, x, y, options) => target.text(text, x * scale, y * scale, options);
        }
        if (property === 'addImage') {
          return (...args) => {
            const scaled = args.slice();
            for (const index of [2, 3, 4, 5]) {
              if (typeof scaled[index] === 'number') scaled[index] *= scale;
            }
            return target.addImage(...scaled);
          };
        }
        if (property === 'setFontSize') {
          return size => target.setFontSize(size * scale);
        }
        if (property === 'setLineWidth') {
          return width => target.setLineWidth(width * scale);
        }
        if (property === 'splitTextToSize') {
          return (text, width, options) => target.splitTextToSize(text, width * scale, options);
        }
        const value = Reflect.get(target, property, target);
        return typeof value === 'function' ? value.bind(target) : value;
      }
    });
  }


  const brandLogoCache = new Map();
  const brandIcons = {
    apple: 'apple', samsung: 'samsung', xiaomi: 'xiaomi', acer: 'acer',
    lenovo: 'lenovo', sony: 'sony', lg: 'lg', hp: 'hp', asus: 'asus',
    dell: 'dell', msi: 'msi', microsoft: 'microsoft', google: 'google',
    huawei: 'huawei', honor: 'honor', oppo: 'oppo', oneplus: 'oneplus',
    motorola: 'motorola', panasonic: 'panasonic', bosch: 'bosch',
    canon: 'canon', epson: 'epson', brother: 'brother', jbl: 'jbl',
    bose: 'bose', garmin: 'garmin', gopro: 'gopro', dji: 'dji',
    nintendo: 'nintendo', playstation: 'playstation', dyson: 'dyson',
    rowenta: 'rowenta', electrolux: 'electrolux', whirlpool: 'whirlpool',
    haier: 'haier', tefal: 'tefal', delonghi: 'delonghi', krups: 'krups'
  };
  const brandDomains = {
    apple: 'apple.com', samsung: 'samsung.com', xiaomi: 'mi.com',
    acer: 'acer.com', lenovo: 'lenovo.com', sony: 'sony.com',
    philips: 'philips.com', tcl: 'tcl.com', hisense: 'hisense.com',
    lg: 'lg.com', hp: 'hp.com', asus: 'asus.com', dell: 'dell.com',
    msi: 'msi.com', microsoft: 'microsoft.com', google: 'google.com',
    huawei: 'huawei.com', honor: 'honor.com', oppo: 'oppo.com',
    oneplus: 'oneplus.com', motorola: 'motorola.com', panasonic: 'panasonic.com',
    bosch: 'bosch.com', canon: 'canon-europe.com', epson: 'epson.eu',
    brother: 'brother.eu', jbl: 'jbl.com', bose: 'bose.com',
    garmin: 'garmin.com', gopro: 'gopro.com', dji: 'dji.com',
    nintendo: 'nintendo.com', playstation: 'playstation.com',
    dyson: 'dyson.com', rowenta: 'rowenta.fr', electrolux: 'electrolux.fr',
    whirlpool: 'whirlpool.fr', haier: 'haier-europe.com', tefal: 'tefal.fr',
    delonghi: 'delonghi.com', krups: 'krups.fr'
  };
  const knownBrandNames = [
    'PlayStation', 'Microsoft', 'Panasonic', 'Electrolux', 'Motorola',
    'Samsung', 'Philips', 'Hisense', 'Xiaomi', 'Lenovo', 'Nintendo',
    'DeLonghi', 'Rowenta', 'Whirlpool', 'Brother', 'Huawei', 'OnePlus',
    'Google', 'Apple', 'Acer', 'Asus', 'Sony', 'Bosch', 'Canon',
    'Epson', 'Tefal', 'Krups', 'Garmin', 'GoPro', 'Dyson', 'Haier',
    'Honor', 'Oppo', 'JBL', 'Bose', 'TCL', 'MSI', 'Dell', 'AOC',
    'Thomson', 'Grundig', 'Essentielb'
  ];

  function normalizeBrandKey(value) {
    return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .toLowerCase().replace(/[^a-z0-9]/g, '');
  }

  function resolveProductBrand(product) {
    const direct = String(product.brand || '').trim();
    if (direct) return direct;
    const usefulSpecs = parseSpecs(product.specs)
      .filter(spec => /marque|fabricant|systeme|smart tv/i.test(spec.label))
      .map(spec => spec.value).join(' ');
    const source = String(product.name || '') + ' ' + usefulSpecs;
    for (const brand of knownBrandNames) {
      const phrase = brand.replace(/ /g, '\\s+');
      const pattern = new RegExp('(^|[^a-z0-9])' + phrase + '([^a-z0-9]|$)', 'i');
      if (pattern.test(source)) return brand;
    }
    return '';
  }

  function getBrandLogoCandidates(brand) {
    const key = normalizeBrandKey(brand);
    const candidates = [];
    const slug = brandIcons[key];
    if (slug) candidates.push('https://cdn.simpleicons.org/' + slug + '?viewbox=auto&size=128');
    const domain = brandDomains[key];
    if (domain) candidates.push('https://www.google.com/s2/favicons?domain=' + encodeURIComponent(domain) + '&sz=128');
    return candidates;
  }

  async function loadBrandLogo(brand) {
    const key = normalizeBrandKey(brand);
    if (!key) return null;
    if (brandLogoCache.has(key)) return brandLogoCache.get(key);

    const task = (async () => {
      for (const logoUrl of getBrandLogoCandidates(brand)) {
        let objectUrl = '';
        try {
          const response = await fetch('/api/image?url=' + encodeURIComponent(logoUrl), { cache: 'force-cache' });
          if (!response.ok) continue;
          const blob = await response.blob();
          objectUrl = URL.createObjectURL(blob);
          const image = new Image();
          const loaded = await new Promise((resolve, reject) => {
            image.onload = () => resolve(true);
            image.onerror = reject;
            image.src = objectUrl;
          });
          if (!loaded || !image.naturalWidth || !image.naturalHeight) continue;
          const canvas = document.createElement('canvas');
          canvas.width = image.naturalWidth;
          canvas.height = image.naturalHeight;
          const context = canvas.getContext('2d');
          if (!context) continue;
          context.clearRect(0, 0, canvas.width, canvas.height);
          context.drawImage(image, 0, 0);
          return {
            data: canvas.toDataURL('image/png'),
            format: 'PNG',
            width: canvas.width,
            height: canvas.height
          };
        } catch (error) {
          console.warn('Logo de marque indisponible :', brand, error);
        } finally {
          if (objectUrl) URL.revokeObjectURL(objectUrl);
        }
      }
      return null;
    })();

    brandLogoCache.set(key, task);
    return task;
  }

  function drawProductPage(doc, product, index, imageData, brandLogoData) {
    const pageW = 105;
    const margin = 8;
    const familyName = (families.find(item => item[0] === product.family) || families[4])[1];
    const specs = parseSpecs(product.specs);
    const title = product.name.trim() || 'Désignation à renseigner';
    const brand = resolveProductBrand(product);

    // Header inspired by the E.Leclerc store-sheet model.
    doc.setFillColor(16, 35, 63);
    doc.rect(0, 0, pageW, 12, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text('E.LECLERC', margin, 8);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.text('FICHE PRODUIT', pageW - margin, 8, { align: 'right' });

    // Compact title/photo area. The brand and product family share one line below.
    doc.setTextColor(24, 39, 59);
    doc.setFont('helvetica', 'bold');
    const photoX = 77;
    const titleMaxWidth = photoX - margin - 5;
    let titleFont = title.length > 58 ? 9.4 : title.length > 38 ? 10.8 : 12.2;
    doc.setFontSize(titleFont);
    let allTitleLines = doc.splitTextToSize(title, titleMaxWidth);
    while (allTitleLines.length > 3 && titleFont > 8.8) {
      titleFont -= 0.4;
      doc.setFontSize(titleFont);
      allTitleLines = doc.splitTextToSize(title, titleMaxWidth);
    }
    let titleLines = allTitleLines.slice(0, 2);
    if (allTitleLines.length > 2 && titleLines.length === 2) {
      let lastLine = titleLines[1];
      while (lastLine && doc.getTextWidth(lastLine + "...") > titleMaxWidth) {
        lastLine = lastLine.slice(0, -1).trimEnd();
      }
      titleLines[1] = lastLine + "...";
    }
    doc.setFontSize(titleFont);
    doc.text(titleLines, margin, 26, { lineHeightFactor: 1.05 });

    const photoY = 15;
    const photoW = 22;
    const photoH = 25;
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(222, 229, 237);
    doc.roundedRect(photoX, photoY, photoW, photoH, 1.5, 1.5, 'FD');
    if (imageData) {
      try {
        const maxImageW = photoW - 2;
        const maxImageH = photoH - 2;
        const ratio = Math.min(maxImageW / imageData.width, maxImageH / imageData.height);
        const drawW = imageData.width * ratio;
        const drawH = imageData.height * ratio;
        const drawX = photoX + (photoW - drawW) / 2;
        const drawY = photoY + (photoH - drawH) / 2;
        doc.addImage(imageData.data, imageData.format, drawX, drawY, drawW, drawH, undefined, 'FAST');
      } catch (error) {
        doc.setTextColor(130, 144, 161);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(4.5);
        doc.text('PHOTO', photoX + photoW / 2, photoY + 13, { align: 'center' });
      }
    } else {
      doc.setTextColor(130, 144, 161);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(4.5);
      doc.text('PHOTO PRODUIT', photoX + photoW / 2, photoY + 13, { align: 'center' });
    }

    // Brand logo + readable wordmark in the formerly empty upper-left area.
    if (brand) {
      let wordmarkX = margin;
      if (brandLogoData) {
        const logoBox = 7.5;
        const ratio = Math.min(logoBox / brandLogoData.width, logoBox / brandLogoData.height);
        const logoW = brandLogoData.width * ratio;
        const logoH = brandLogoData.height * ratio;
        const logoX = margin + (logoBox - logoW) / 2;
        const logoY = 14.5 + (logoBox - logoH) / 2;
        try {
          doc.addImage(brandLogoData.data, brandLogoData.format, logoX, logoY, logoW, logoH, undefined, 'FAST');
          wordmarkX = margin + logoBox + 2;
        } catch (error) {
          console.warn('Logo non intégré au PDF :', brand, error);
        }
      }
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.2);
      doc.setTextColor(65, 83, 106);
      doc.text(brand.toUpperCase(), wordmarkX, 19.8);
    }

    // Family badge remains below the title.
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(5.1);
    const familyWidth = Math.min(43, Math.max(28, doc.getTextWidth(familyName.toUpperCase()) + 5));
    doc.setFillColor(235, 242, 250);
    doc.roundedRect(margin, 37, familyWidth, 6, 1.2, 1.2, 'F');
    doc.setTextColor(54, 94, 143);
    doc.text(familyName.toUpperCase(), margin + 2.5, 40.9);

    doc.setDrawColor(218, 227, 238);
    doc.line(margin, 46, pageW - margin, 46);

    doc.setTextColor(49, 68, 91);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.text('CARACTÉRISTIQUES', margin, 51);
    const colGap = 3;
    const colW = (pageW - margin * 2 - colGap) / 2;
    const rowH = 11.5;
    for (let i = 0; i < 6; i++) {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = margin + col * (colW + colGap);
      const y = 54 + row * (rowH + 2);
      if (!specs[i]) continue;
      doc.setFillColor(242, 246, 251);
      doc.roundedRect(x, y, colW, rowH, 1.2, 1.2, 'F');
      doc.setTextColor(91, 112, 137);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(5.1);
      doc.text(specs[i].label.toUpperCase(), x + 2.5, y + 3.8);
      doc.setTextColor(25, 43, 66);
      doc.setFont('helvetica', 'normal');
      addWrappedText(doc, specs[i].value, x + 2.5, y + 8.0, colW - 5, 6.1, 2);
    }

    // Display only sourced indicators that apply to the product category.
    const indicators = [];
    if (product.durabilityIndex !== null && product.durabilityIndex !== undefined && product.durabilityIndex !== '') {
      indicators.push({ label: 'DURABILITÉ', value: product.durabilityIndex, type: 'score' });
    }
    if (product.repairabilityIndex !== null && product.repairabilityIndex !== undefined && product.repairabilityIndex !== '') {
      indicators.push({ label: 'RÉPARABILITÉ', value: product.repairabilityIndex, type: 'score' });
    }
    if (product.repairabilityClass) {
      indicators.push({ label: 'RÉPARABILITÉ UE', value: product.repairabilityClass, type: 'energy' });
    }
    if (product.energyClass) {
      indicators.push({
        label: 'ÉNERGIE',
        value: product.energyClass,
        type: 'energy',
        detail: product.energyConsumption || ''
      });
    }
    if (indicators.length > 0) {
      const count = Math.min(indicators.length, 4);
      const gap = 2;
      const width = (pageW - margin * 2 - gap * (count - 1)) / count;
      indicators.slice(0, 4).forEach((item, i) => {
        drawEnvironmentalCard(doc, margin + i * (width + gap), 94, width, item.label, item.value, item.type, item.detail || '');
      });
    }

    // Warranty text now wraps inside a taller card instead of overflowing the page.
    doc.setFillColor(247, 249, 252);
    doc.setDrawColor(228, 234, 241);
    doc.roundedRect(margin, 109, pageW - margin * 2, 16, 1.2, 1.2, 'FD');
    doc.setTextColor(69, 87, 109);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(5.2);
    doc.text('GARANTIE LÉGALE', margin + 2.5, 112.6);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(35, 52, 74);
    const warrantyText = String(product.warranty || '').trim() || 'Voir conditions du fabricant';
    doc.setFontSize(5.0);
    let warrantyLines = doc.splitTextToSize(warrantyText, pageW - margin * 2 - 5).slice(0, 3);
    if (warrantyLines.length === 3 && doc.splitTextToSize(warrantyText, pageW - margin * 2 - 5).length > 3) {
      const last = warrantyLines[2];
      warrantyLines[2] = last.length > 3 ? last.slice(0, -3) + '...' : last + '...';
    }
    doc.text(warrantyLines, margin + 2.5, 116.4, { lineHeightFactor: 1.05 });

    if (product.sparePartsDuration) {
      doc.setTextColor(67, 82, 101);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(4.9);
      const spareText = 'Disponibilité des pièces détachées : ' + product.sparePartsDuration;
      const spareLines = doc.splitTextToSize(spareText, pageW - margin * 2).slice(0, 2);
      doc.text(spareLines, margin, 128.2, { lineHeightFactor: 1.0 });
    }

    const canvas = document.createElement('canvas');
    window.JsBarcode(canvas, product.ean, {
      format: 'EAN13', width: 2, height: 38, displayValue: false, margin: 0,
      lineColor: '#14263d', background: '#ffffff'
    });
    doc.addImage(canvas.toDataURL('image/png'), 'PNG', margin, 133, 36, 8);
    doc.setTextColor(35, 52, 74);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.8);
    doc.text(product.ean, margin, 144);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(135, 147, 162);
    doc.setFontSize(5.2);
    doc.text('FICHE ' + String(index + 1).padStart(2, '0'), pageW - margin, 144, { align: 'right' });
  }

  async function downloadPdf() {
    try {
      if (!products.length) {
        setStatus('Ajoutez au moins une fiche avant de télécharger le PDF.', true);
        return;
      }
      const productsWithoutSpecs = products.filter(product => {
        const filledSpecs = parseSpecs(product.specs).filter(spec =>
          spec.value && !/^à compléter$|^non communiqué$/i.test(spec.value.trim())
        );
        return filledSpecs.length === 0;
      });
      if (productsWithoutSpecs.length) {
        const codes = productsWithoutSpecs.map(product => product.ean).join(', ');
        setStatus('Fiche(s) sans caractéristiques : ' + codes + '. Renseignez au moins une caractéristique avant l’export.', true);
        return;
      }
      if (!window.jspdf || !window.jspdf.jsPDF || !window.JsBarcode) {
        setStatus('Les modules PDF ne sont pas chargés. Vérifiez votre connexion puis rechargez la page.', true);
        return;
      }
      downloadBtn.disabled = true;
      setStatus('Préparation du PDF et récupération des photos produits…');
      const media = await Promise.all(products.map(async product => ({
        image: await loadProductImage(product.image),
        logo: await loadBrandLogo(resolveProductBrand(product))
      })));
      const size = paperSizes[paperFormat.value] || paperSizes.A6;
      const scale = size.width / 105;
      const doc = new window.jspdf.jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: [size.width, size.height],
        compress: true
      });
      const scaledDoc = createScaledPdfDocument(doc, scale);
      products.forEach((product, index) => {
        if (index > 0) doc.addPage([size.width, size.height], 'portrait');
        drawProductPage(scaledDoc, product, index, media[index].image, media[index].logo);
      });
      doc.save('TechSheet-fiches-' + paperFormat.value + '.pdf');
      setStatus(products.length + ' fiche(s) exportée(s) dans un PDF ' + paperFormat.value + '.');
    } catch (error) {
      console.error('TechSheet - erreur PDF :', error);
      setStatus('La création du PDF a échoué. Rechargez la page et réessayez.', true);
    } finally {
      downloadBtn.disabled = products.length === 0;
    }
  }

  input.addEventListener('input', updateCount);
  paperFormat.addEventListener('change', updateFormatPresentation);
  generateBtn.addEventListener('click', addProducts);
  downloadBtn.addEventListener('click', downloadPdf);
  updateCount();
  renderProducts();
  updateFormatPresentation();
  setStatus('Application prête. Saisissez un EAN-13 puis cliquez sur « Préparer les fiches ».');
});
