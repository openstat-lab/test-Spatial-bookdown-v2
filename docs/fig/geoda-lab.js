(() => {
  const panel = document.querySelector('#geoda-lab');
  if (!panel || !window.GeoDaLabData) return;
  const data = window.GeoDaLabData;
  const menus = ['File','Edit','Tools','Table','Map','Explore','Clusters','Space','Time','Regression','Options','Help'];
  panel.innerHTML = '<div class="lab-title">GeoDa</div><nav class="lab-menu" aria-label="GeoDa 菜单"></nav><div class="lab-tools"></div><div class="lab-workspace"><svg viewBox="0 0 600 410" aria-label="空间图层"></svg><div class="lab-overlay" hidden></div></div><div class="lab-status" aria-live="polite"></div>';
  const find = name => panel.querySelector(name);
  const title = find('.lab-title');
  const overlay = find('.lab-overlay');
  const status = find('.lab-status');
  const svg = find('svg');
  let current = null;
  let weights = [];
  let selection = -1;
  let activeTable = null;
  let graph = null;

  function button(label, action, disabled = false) {
    const element = document.createElement('button');
    element.type = 'button';
    element.textContent = label;
    element.disabled = disabled;
    element.addEventListener('click', action);
    return element;
  }
  function windowBox(name, content, parent = overlay) {
    if (parent === overlay) {
      overlay.replaceChildren();
      overlay.hidden = false;
    }
    const box = document.createElement('section');
    box.className = 'lab-dialog';
    box.setAttribute('role','dialog');
    box.setAttribute('aria-label',name);
    const bar = document.createElement('header');
    bar.textContent = name;
    bar.append(button('×', () => {
      if (parent === overlay) overlay.hidden = true;
      box.remove();
      activeTable = null;
    }));
    box.append(bar, content);
    parent.append(box);
    box.querySelector('input, select, button:not(header button)')?.focus();
    return box;
  }
  function content(markup) {
    const body = document.createElement('div');
    body.className = 'lab-body';
    body.innerHTML = markup;
    return body;
  }
  function loadLayer(name) {
    current = data[name];
    weights = [];
    selection = -1;
    activeTable = null;
    graph = null;
    title.textContent = 'Map - ' + name;
    svg.replaceChildren();
    current.paths.forEach((value, index) => {
      const shape = document.createElementNS(svg.namespaceURI,'path');
      shape.setAttribute('d', value);
      shape.setAttribute('fill-rule','evenodd');
      shape.addEventListener('click', () => select(index));
      svg.append(shape);
    });
    status.textContent = current.rows.length + ' observations';
    overlay.hidden = true;
    updateMenus();
  }
  function select(index) {
    selection = index;
    const neighbors = graph?.weight.links[index] ?? [];
    const outgoing = new Set(neighbors);
    svg.querySelectorAll('path').forEach((path, i) => {
      path.classList.toggle('selected', i === index);
      path.classList.toggle('lab-neighbor', outgoing.has(i + 1));
    });
    svg.querySelector('.lab-links')?.remove();
    if (graph?.lines) {
      const group = document.createElementNS(svg.namespaceURI, 'g');
      group.setAttribute('class', 'lab-links');
      const [x1, y1] = current.centers[index];
      for (const neighbor of neighbors) {
        const [x2, y2] = current.centers[neighbor - 1];
        const line = document.createElementNS(svg.namespaceURI, 'line');
        for (const [key, value] of Object.entries({x1, y1, x2, y2})) line.setAttribute(key, value);
        group.append(line);
      }
      svg.append(group);
    }
    activeTable?.querySelectorAll('tbody tr').forEach((row, i) => row.classList.toggle('selected', i === index));
    const field = graph?.weight.field ?? current.id[0];
    status.textContent = field + ': ' + current.rows[index][field] + (graph
      ? ' → ' + (neighbors.map(n => current.rows[n - 1][field]).join(', ') || '无邻居') : '');
  }
  function openData() {
    const body = content('<div class="lab-connect"><div><div class="lab-tabs"><b>File</b><span>Database</span><span>Web</span></div><p><label>Input file <input readonly></label> <button type="button" class="browse" aria-label="Browse">📂</button></p><button class="lab-drop" type="button">Drop files here</button><p>Data Source Overview/Help: <a href="https://geodacenter.github.io/formats.html">GeoDa formats</a></p></div><div><div class="lab-tabs"><span>Recent</span><b>Sample Data</b></div><div class="lab-samples"></div></div></div><footer></footer>');
    let chosen = '';
    const footer = body.querySelector('footer');
    const connect = button('Connect', () => loadLayer(chosen), true);
    footer.append(connect, button('Close', () => { overlay.hidden = true; }));
    function choose(name) {
      chosen = name;
      body.querySelector('input').value = 'data/' + name + '.shp';
      connect.disabled = false;
    }
    const samples = body.querySelector('.lab-samples');
    for (const name of Object.keys(data)) samples.append(button(name, () => choose(name)));
    function browse() {
      const picker = content('<p>ESRI Shapefile (*.shp)</p>');
      for (const name of Object.keys(data)) picker.append(button(name + '.shp', () => { choose(name); popup.remove(); connect.focus(); }));
      const popup = windowBox('Open an ESRI Shapefile', picker, box);
    }
    body.querySelector('.browse').onclick = browse;
    body.querySelector('.lab-drop').onclick = browse;
    const box = windowBox('Connect to Data Source', body);
  }
  function table() {
    const body = content('<div class="lab-table"><table><thead></thead><tbody></tbody></table></div>');
    const fields = Object.keys(current.rows[0]);
    const head = body.querySelector('thead').insertRow();
    for (const field of fields) {
      const cell = document.createElement('th');
      cell.textContent = field;
      head.append(cell);
    }
    current.rows.forEach((record, i) => {
      const row = body.querySelector('tbody').insertRow();
      row.tabIndex = 0;
      row.classList.toggle('selected', i === selection);
      row.onclick = () => select(i);
      row.onkeydown = event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); select(i); } };
      for (const field of fields) row.insertCell().textContent = record[field] ?? '';
    });
    windowBox('Table - ' + title.textContent.slice(6), body);
    activeTable = body;
  }
  function manager() {
    const body = content('<div class="lab-weights"><div class="lab-manager-buttons"></div><label>Weights Name<select size="4"></select></label><p><button disabled>Intersection</button> <button disabled>Union</button> <button disabled>Make Symmetric</button></p><table><thead><tr><th>Property</th><th>Value</th></tr></thead><tbody></tbody></table></div>');
    const names = body.querySelector('select');
    const rows = body.querySelector('tbody');
    for (const weight of weights) names.append(new Option(weight.name));
    body.querySelector('.lab-manager-buttons').append(button('Create', () => createWeights(box)), button('Load', () => {}, true), button('Remove', () => {}, true));
    function properties() {
      rows.replaceChildren();
      const weight = weights[names.selectedIndex];
      if (!weight) return;
      const counts = weight.links.map(group => group.length);
      const fields = {'Type': weight.kind, 'ID Variable': weight.field, 'Observations': counts.length,
        'Min Neighbors': Math.min(...counts), 'Max Neighbors': Math.max(...counts),
        'Mean Neighbors': (counts.reduce((sum, n) => sum + n, 0) / counts.length).toFixed(2)};
      for (const [key,value] of Object.entries(fields)) {
        const row = rows.insertRow();
        row.insertCell().textContent = key;
        row.insertCell().textContent = value;
      }
    }
    names.onchange = properties;
    if (weights.length) names.selectedIndex = weights.length - 1;
    const footer = document.createElement('footer');
    const histogram = button('Histogram', () => {
      const weight = weights[names.selectedIndex];
      if (!weight) return;
      const frequencies = new Map();
      for (const neighbors of weight.links) {
        frequencies.set(neighbors.length, (frequencies.get(neighbors.length) || 0) + 1);
      }
      const view = content('<div class="lab-histogram"></div><footer></footer>');
      const max = Math.max(...frequencies.values());
      for (const [neighbors, count] of [...frequencies].sort((a, b) => a[0] - b[0])) {
        const bar = document.createElement('div');
        bar.textContent = neighbors + ' neighbors: ' + count;
        bar.style.setProperty('--bar', (100 * count / max) + '%');
        view.firstElementChild.append(bar);
      }
      const chart = windowBox('Connectivity Histogram - ' + weight.name, view, box);
      view.querySelector('footer').append(button('Close', () => chart.remove()));
    }, !weights.length);
    function viewConnectivity(lines) {
      const weight = weights[names.selectedIndex];
      if (!weight) return;
      graph = {weight, lines};
      overlay.hidden = true;
      select(selection < 0 ? 0 : selection);
    }
    footer.append(histogram, button('Connectivity Map', () => viewConnectivity(false), !weights.length),
                  button('Connectivity Graph', () => viewConnectivity(true), !weights.length));
    body.append(footer);
    const box = windowBox('Weights Manager',body);
    box.classList.add('lab-weight-manager');
    properties();
  }
  function createWeights(parent) {
    const body = content('<p><label>Select ID Variable <select><option value=""></option></select></label> <button disabled>Add ID Variable…</button></p><div class="lab-tabs"><b>Contiguity Weight</b><span>Distance Weight</span></div><fieldset disabled><p><label><input type="radio" name="contiguity" value="queen" checked> Queen contiguity</label></p><p><label><input type="radio" name="contiguity" value="rook"> Rook contiguity</label></p><p><label>Order of contiguity <input type="number" min="1" max="10" value="1"></label></p><p><label><input type="checkbox"> Include lower orders</label></p></fieldset><footer></footer>');
    const fields = body.querySelector('select');
    const tabs = body.querySelector('.lab-tabs');
    const contiguity = body.querySelector('fieldset');
    const distance = document.createElement('fieldset');
    distance.innerHTML = '<p>Distance metric: Euclidean · EPSG:5070</p><p><label><input type="radio" checked> K Nearest Neighbors</label></p><p><label>Number of Neighbors <input type="number" min="1" value="5" required></label></p>';
    distance.hidden = true;
    contiguity.after(distance);
    const kInput = distance.querySelector('[type=number]');
    kInput.max = current.rows.length - 1;
    let distanceMode = false;
    const contigTab = button('Contiguity Weight', () => switchTab(false));
    const distanceTab = button('Distance Weight', () => switchTab(true));
    tabs.replaceChildren(contigTab, distanceTab);
    function switchTab(useDistance) {
      distanceMode = useDistance;
      contiguity.hidden = useDistance;
      distance.hidden = !useDistance;
      contigTab.setAttribute('aria-pressed', String(!useDistance));
      distanceTab.setAttribute('aria-pressed', String(useDistance));
    }
    switchTab(false);
    for (const key of Object.keys(current.rows[0])) {
      const values = current.rows.map(row => row[key]);
      if (values.every(value => Number.isInteger(value) || typeof value === 'string') &&
          new Set(values).size === values.length) fields.append(new Option(key));
    }
    const add = button('Create', save, true);
    const fieldset = body.querySelector('fieldset');
    fields.onchange = () => { add.disabled = fieldset.disabled = distance.disabled = !fields.value; };
    distance.disabled = true;
    body.querySelector('footer').append(add,button('Close', () => modal.remove()));
    const modal = windowBox('Weights File Creation', body, parent);
    modal.classList.add('lab-weight-creation');
    const orderInput = body.querySelector('[type=number]');
    const lowerInput = body.querySelector('[type=checkbox]');
    function updateOrder() {
      lowerInput.disabled = Number(orderInput.value) <= 1;
      if (lowerInput.disabled) lowerInput.checked = false;
    }
    orderInput.addEventListener('input', updateOrder);
    updateOrder();
    function save() {
      if (distanceMode && !kInput.reportValidity()) return;
      const k = Number(kInput.value);
      const kind = distanceMode ? k + ' Nearest Neighbors' : contiguity.querySelector('input:checked').value;
      const field = fields.value;
      const order = Math.min(10, Math.max(1, Number(body.querySelector('[type=number]').value) || 1));
      const lower = body.querySelector('[type=checkbox]').checked;
      const base = current[kind];
      const pointDistance = (i, j) => {
        const [x, y] = current.projected[i];
        const [a, b] = current.projected[j];
        return Math.hypot(x - a, y - b);
      };
      const links = distanceMode ? current.projected.map((_, i) =>
        current.projected.map((_, j) => ({id: j + 1, distance: pointDistance(i, j)}))
          .filter(point => point.id !== i + 1)
          .sort((a, b) => a.distance - b.distance || a.id - b.id)
          .slice(0, k).map(point => point.id)
      ) : base.map((_, index) => {
        let frontier = [index + 1];
        const seen = new Set(frontier);
        const result = [];
        for (let depth = 1; depth <= order; depth++) {
          frontier = [...new Set(frontier.flatMap(id => base[id - 1]).filter(id => id > 0 && !seen.has(id)))];
          frontier.forEach(id => seen.add(id));
          if (lower || depth === order) result.push(...frontier);
        }
        return result;
      });
      const saveBody = content('<p><label>File name <input></label></p><footer></footer>');
      const input = saveBody.querySelector('input');
      const extension = distanceMode ? '.gwt' : '.gal';
      input.value = title.textContent.slice(6) + '_' + (distanceMode ? k + 'nn' : kind) + extension;
      const box = windowBox('Save Weights File', saveBody, modal);
      saveBody.querySelector('footer').append(button('Save', () => {
        if (!input.value.trim()) return;
        const name = input.value.trim().replace(/\.(gal|gwt)$/i, '') + extension;
        const id = index => current.rows[index][field];
        if (current.rows.some(row => /\s/.test(String(row[field])))) {
          input.setCustomValidity('Weight IDs must be single tokens. Select an integer ID field.');
          input.reportValidity();
          return;
        }
        const layer = title.textContent.slice(6);
        const lines = ['0 ' + links.length + ' ' + layer + ' ' + field];
        links.forEach((neighbors, i) => {
          if (distanceMode) {
            for (const n of neighbors) lines.push([id(i), id(n - 1), pointDistance(i, n - 1)].join(' '));
          } else {
            lines.push(id(i) + ' ' + neighbors.length, neighbors.map(n => id(n - 1)).join(' '));
          }
        });
        const url = URL.createObjectURL(new Blob([lines.join('\n') + '\n'], {type:'text/plain'}));
        const download = document.createElement('a');
        download.href = url;
        download.download = name;
        download.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        weights.push({name, field, kind, links});
        manager();
      }),button('Cancel', () => box.remove()));
    }
  }
  function updateMenus() {
    for (const control of panel.querySelectorAll('[data-layer]')) control.disabled = !current;
  }
  for (const name of menus) {
    const dropdown = document.createElement('details');
    const label = document.createElement('summary');
    label.textContent = name;
    const actions = {File:['Open…',openData],Tools:['Weights Manager',manager],Table:['Open Table',table]};
    if (!actions[name]) {
      const inactive = document.createElement('span');
      inactive.textContent = name;
      find('.lab-menu').append(inactive);
      continue;
    }
    const [caption, action] = actions[name];
    const command = button(caption, () => { dropdown.open = false; action(); });
    if (name !== 'File') command.dataset.layer = '';
    dropdown.append(label, command);
    find('.lab-menu').append(dropdown);
  }
  for (const [symbol, label, action] of [['📁','Open',openData],['▦','Table',table],['W','Weights Manager',manager]]) {
    const tool = button(symbol, action);
    tool.title = label;
    tool.setAttribute('aria-label',label);
    if (label !== 'Open') tool.dataset.layer = '';
    find('.lab-tools').append(tool);
  }
  updateMenus();
  openData();
})();
