/* Local Close Chamber experiments, stored separately by ficha type. */
const CloseChamber = (() => {
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const newId = () => { const b = crypto.getRandomValues(new Uint8Array(16)); b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128; return [...b].map((v,i) => (i === 4 || i === 6 || i === 8 || i === 10 ? '-' : '') + v.toString(16).padStart(2,'0')).join(''); };
  const options = (values, selected = '') => values.map(v => `<option value="${esc(v)}" ${v === selected ? 'selected' : ''}>${esc(v)}</option>`).join('');
  const dateInputValue = date => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  const header = (title, menu = '') => `<header class="experiment-header"><button type="button" class="btn-icon ${title === 'Close Chamber' ? 'collection-back' : ''}" data-back aria-label="Volver">←</button><div class="experiment-header-copy"><div class="experiment-title">${esc(title)}</div><div class="header-subtitle">Close Chamber</div></div>${menu}</header>`;
  const bindBack = (root, fn) => root.querySelector('[data-back]').addEventListener('click', fn);
  const calculate = (row, item) => RadonCalc.calculate(row.electretType, row.startDate, row.startTime, row.endDate, row.endTime,
    row.initialVoltage, row.finalVoltage, row.backgroundGamma, item?.altitude);

  const hasGran = item => item.useGranulometry !== false;
  const sampleGroups = item => hasGran(item) ? item.granulometries : ['Tabla general'];
  const allGroups = item => [...sampleGroups(item), ...(item.control ? ['Grupo de control'] : [])];
  const material = item => item.materialType === 'Otro' ? item.materialTypeOther || 'Otro' : item.materialType;

  async function list(root, context) {
    const {navigate, toast} = context;
    const items = (await DB.getAllFichas()).filter(x => x.tipo === 'close-chamber').sort((a,b) => b.updatedAt.localeCompare(a.updatedAt));
    root.innerHTML = `<main class="experiment-screen experiment-list-screen">${header('Close Chamber', '<button class="btn-icon" data-menu aria-label="Menú" title="Más opciones"><svg class="menu-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg></button>')}<section class="experiment-content"><div class="experiment-list">${items.map(x => `<article class="ficha-card"><button class="experiment-card-main ficha-card-main" data-open="${esc(x.id)}"><span class="experiment-local-status">● Solo en este dispositivo</span><span class="experiment-card-top"><span class="experiment-card-name">${esc(x.name)}</span><span class="ficha-badge ${x.isCompleted ? 'complete' : 'partial'}">${x.isCompleted ? '✓ Completado' : '⏳ Parcial'}</span></span><span class="experiment-card-meta">${sampleGroups(x).length * x.weights.length} tratamientos · Responsable: ${esc(x.responsible)}</span><span class="experiment-card-meta">Actualizado ${esc(new Date(x.updatedAt).toLocaleDateString('es-EC'))}</span></button><div class="ficha-card-actions"><button class="ficha-action-btn" data-card-edit="${esc(x.id)}">✏️ Editar</button><button class="ficha-action-btn" data-card-pdf="${esc(x.id)}">📄 PDF</button><button class="ficha-action-btn" data-card-json="${esc(x.id)}">💾 JSON</button><button class="ficha-action-btn" data-card-export="${esc(x.id)}">📄 CSV</button><button class="ficha-action-btn danger" data-card-delete="${esc(x.id)}" aria-label="Eliminar experimento">🗑️</button></div></article>`).join('') || '<div class="empty-state"><div class="empty-icon chamber-empty-icon"><svg viewBox="0 0 100 90" aria-hidden="true"><path d="M45 18a5 5 0 0 1 10 0M40 18h20v13H40z"/><path d="M40 30c-15 4-24 15-24 27v14c0 9 15 14 34 14s34-5 34-14V57c0-12-9-23-24-27"/><path class="chamber-label" d="M17 58h66v15H17z"/><path d="M20 76c8 4 18 6 30 6s22-2 30-6"/></svg></div><div class="empty-title">Todavía no hay experimentos</div><div class="empty-subtitle">Crea un diseño para empezar a registrar mediciones.</div><button class="btn btn-primary" data-new>Crear experimento</button></div>'}</div>${items.length ? '<button class="btn btn-primary btn-full chamber-all-export" data-export-all>Descargar CSV de todos los experimentos</button>' : ''}</section>${items.length ? '<button class="fab experiment-add-button" type="button" data-new aria-label="Crear experimento" title="Crear experimento">+</button>' : ''}</main>`;
    bindBack(root, () => navigate('start'));
    root.querySelector('[data-menu]').onclick = e => context.showMenu(e, 'close-chamber');
    root.querySelector('[data-new]').onclick = () => create(root, context);
    root.querySelectorAll('[data-open]').forEach(b => b.onclick = () => navigate('close-chamber-detail', {id:b.dataset.open}));
    root.querySelector('[data-export-all]')?.addEventListener('click', () => exportCsv(items));
    root.querySelectorAll('[data-card-pdf]').forEach(b => b.onclick = () => previewPdf(items.find(x => x.id === b.dataset.cardPdf), toast));
    root.querySelectorAll('[data-card-export]').forEach(b => b.onclick = () => exportCsv(items.find(x => x.id === b.dataset.cardExport)));
    root.querySelectorAll('[data-card-json]').forEach(b => b.onclick = () => exportJson(items.find(x => x.id === b.dataset.cardJson)));
    root.querySelectorAll('[data-card-edit]').forEach(b => b.onclick = () => create(root, context, items.find(x => x.id === b.dataset.cardEdit)));
    root.querySelectorAll('[data-card-delete]').forEach(b => b.onclick = async () => { const item = items.find(x => x.id === b.dataset.cardDelete); if (!item || !await context.confirm('Eliminar experimento', `Se eliminará <strong>${esc(item.name)}</strong> y todos sus registros.`)) return; await DB.deleteFicha(item.id); context.toast('Experimento eliminado', 'success'); await list(root, context); });
  }
  function create(root, context, existing = null) {
    const {navigate, toast} = context;
    root.innerHTML = `<main class="experiment-screen">${header(existing ? 'Editar experimento' : 'Nuevo experimento')}<form class="experiment-content experiment-form chamber-content" data-form>
      <section class="experiment-panel"><h2>1. IDENTIFICACIÓN</h2><label class="experiment-field"><span>Tipo de material <span class="required-mark">*</span></span><select name="materialType" required><option value="">Selecciona un tipo</option><option value="Alimentos">Alimentos</option><option value="Fertilizantes">Fertilizantes</option><option value="Otro">Otro</option></select></label><label class="experiment-field" data-other-material hidden><span>Especifica el tipo de material <span class="required-mark">*</span></span><input name="materialTypeOther" maxlength="100"></label><label class="experiment-field"><span data-name-label>Nombre del material <span class="required-mark">*</span></span><input name="name" required maxlength="100"></label><label class="experiment-field"><span>Marca · opcional</span><input name="brand" maxlength="100"></label><label class="experiment-field"><span>Origen (donde se compró) · opcional</span><input name="origin" maxlength="150"></label></section>
      <section class="experiment-panel"><h2>2. UBICACIÓN DEL EXPERIMENTO</h2><div class="field-row coordinate-fields"><div class="field"><label for="chamber-latitude">Latitud <span class="required-mark">*</span></label><input id="chamber-latitude" name="latitude" type="text" data-decimal inputmode="decimal" required></div><div class="field"><label for="chamber-longitude">Longitud <span class="required-mark">*</span></label><input id="chamber-longitude" name="longitude" type="text" data-decimal inputmode="decimal" required></div></div><div class="field"><label for="chamber-altitude">Altura sobre el nivel del mar <span class="unit-symbol">[m.s.n.m]</span> <span class="required-mark">*</span></label><input id="chamber-altitude" name="altitude" type="text" data-decimal inputmode="decimal" required></div><div class="location-actions"><button type="button" class="btn btn-ghost btn-full" data-location>📍 Obtener coordenadas y altura del dispositivo</button><div class="location-status" data-location-status role="status" aria-live="polite">También puedes escribir o corregir la ubicación manualmente.</div></div></section>
      <section class="experiment-panel"><h2>3. DISEÑO EXPERIMENTAL</h2><div class="field"><label for="use-granulometry">¿Incluir granulometría?</label><select id="use-granulometry" name="useGranulometry"><option value="true">Sí</option><option value="false">No</option></select></div><div data-gran-settings><label class="experiment-field chamber-count"><span>Cantidad de granulometrías <span class="required-mark">*</span></span><input name="granCount" type="number" min="1" max="50" value="1" required></label><div data-gran></div></div><label class="experiment-field chamber-count"><span>Cantidad de pesos <span class="required-mark">*</span></span><input name="weightCount" type="number" min="1" max="50" value="1" required></label><div data-weight></div><label class="experiment-control"><input type="checkbox" name="control"> Incluir grupo de control</label><label class="experiment-field"><span>Nombre completo del responsable <span class="required-mark">*</span></span><input name="responsible" required maxlength="150"></label></section>
      <section class="experiment-review" data-review aria-live="polite"></section><button class="btn btn-primary btn-full btn-lg" type="submit">${existing ? 'Actualizar diseño' : 'Crear experimento'}</button><button class="btn btn-ghost btn-full" type="button" data-cancel>Cancelar</button></form></main>`;
    const form = root.querySelector('[data-form]');
    DecimalInput.bind(form);
    const fields = (container, count, label, initial = null) => {
      const old = initial || [...container.querySelectorAll('input')].map(i => i.value);
      container.innerHTML = Array.from({length: Math.min(50, Math.max(0, Number(count) || 0))}, (_, i) => `<label class="experiment-field"><span>${label} ${i+1} <span class="required-mark">*</span></span><input required maxlength="80" value="${esc(old[i] || '')}" placeholder="${label === 'Peso' ? 'Ej. 2 g' : 'Ej. 100 mm'}"></label>`).join('');
    };
    const update = () => {
      const useGran = form.useGranulometry.value === 'true';
      root.querySelector('[data-gran-settings]').hidden = !useGran;
      root.querySelectorAll('[data-gran-settings] input').forEach(el => el.disabled = !useGran);
      const other = form.materialType.value === 'Otro';
      root.querySelector('[data-other-material]').hidden = !other; form.materialTypeOther.required = other;
      const gs = useGran ? [...root.querySelectorAll('[data-gran] input')].map(i => i.value.trim()).filter(Boolean) : [];
      const ws = [...root.querySelectorAll('[data-weight] input')].map(i => i.value.trim()).filter(Boolean);
      root.querySelector('[data-name-label]').innerHTML = `${form.materialType.value === 'Alimentos' ? 'Nombre del alimento' : form.materialType.value === 'Fertilizantes' ? 'Nombre del fertilizante' : 'Nombre del material'} <span class="required-mark">*</span>`;
      root.querySelector('[data-review]').innerHTML = `<h2>4. REVISIÓN DEL DISEÑO</h2><p><strong>${form.materialType.value === 'Alimentos' ? 'Alimento' : form.materialType.value === 'Fertilizantes' ? 'Fertilizante' : esc(form.materialTypeOther.value || 'Material')}:</strong> ${esc(form.elements.name.value || '—')}</p><p><strong>Marca:</strong> ${esc(form.brand.value || '—')} · <strong>Origen:</strong> ${esc(form.origin.value || '—')}</p><p><strong>Ubicación:</strong> ${esc(form.elements.latitude.value || '—')}, ${esc(form.elements.longitude.value || '—')} · ${esc(form.elements.altitude.value || '—')} m.s.n.m</p><p><strong>Granulometrías:</strong> ${esc(gs.join(', ') || '—')}</p><p><strong>Pesos:</strong> ${esc(ws.join(', ') || '—')}</p><p><strong>Tratamientos:</strong> ${(useGran ? Number(form.granCount.value || 0) : 1) * Number(form.weightCount.value || 0)}</p><p><strong>Grupo de control:</strong> ${form.control.checked ? 'Sí' : 'No'}</p><p><strong>Responsable:</strong> ${esc(form.responsible.value || '—')}</p>`;
    };
    if (existing) { form.useGranulometry.value = String(hasGran(existing)); form.materialType.value = ['Alimentos','Fertilizantes','Otro'].includes(existing.materialType) ? existing.materialType : 'Otro'; form.materialTypeOther.value = existing.materialTypeOther || (form.materialType.value === 'Otro' && existing.materialType !== 'Otro' ? existing.materialType : ''); form.elements.name.value = existing.name; form.brand.value = existing.brand; form.origin.value = existing.origin || ''; form.responsible.value = existing.responsible; form.elements.latitude.value = existing.latitude || ''; form.elements.longitude.value = existing.longitude || ''; form.elements.altitude.value = existing.altitude ?? ''; form.granCount.value = existing.granulometries.length || 1; form.weightCount.value = existing.weights.length; form.control.checked = existing.control; }
    fields(root.querySelector('[data-gran]'), form.granCount.value, 'Granulometría', existing?.granulometries); fields(root.querySelector('[data-weight]'), form.weightCount.value, 'Peso', existing?.weights); update();
    form.addEventListener('input', e => { if(e.target.name === 'granCount') fields(root.querySelector('[data-gran]'), e.target.value, 'Granulometría'); if(e.target.name === 'weightCount') fields(root.querySelector('[data-weight]'), e.target.value, 'Peso'); update(); });
    root.querySelector('[data-location]').addEventListener('click', () => {
      const status = root.querySelector('[data-location-status]');
      if (!navigator.geolocation) { status.textContent = 'Geolocalización no disponible; ingresa los valores manualmente.'; return; }
      const button = root.querySelector('[data-location]'); button.disabled = true; button.textContent = '⌛ Obteniendo ubicación…';
      navigator.geolocation.getCurrentPosition(position => {
        form.elements.latitude.value = position.coords.latitude.toFixed(6); form.elements.longitude.value = position.coords.longitude.toFixed(6);
        if (Number.isFinite(position.coords.altitude)) form.elements.altitude.value = position.coords.altitude.toFixed(1);
        form.querySelectorAll('[data-decimal]').forEach(DecimalInput.validate);
        status.textContent = Number.isFinite(position.coords.altitude) ? 'Coordenadas y altura obtenidas.' : 'El dispositivo no proporcionó la altura; ingrésala manualmente.';
        button.disabled = false; button.textContent = '📍 Actualizar coordenadas y altura'; update();
      }, error => { status.textContent = error.code === 1 ? 'Permiso denegado; ingresa la ubicación manualmente.' : 'No se obtuvo la ubicación; ingrésala manualmente.'; button.disabled = false; button.textContent = '📍 Obtener coordenadas y altura del dispositivo'; }, {enableHighAccuracy:true, timeout:15000, maximumAge:60000});
    });
    form.addEventListener('change', update);
    form.onsubmit = async e => { e.preventDefault(); form.querySelectorAll('[data-decimal]').forEach(DecimalInput.validate); if (!form.reportValidity()) return;
      const granulometries = form.useGranulometry.value === 'true' ? [...root.querySelectorAll('[data-gran] input')].map(i => i.value.trim()) : [];
      const weights = [...root.querySelectorAll('[data-weight] input')].map(i => i.value.trim());
      if ([...granulometries, ...weights, form.elements.name.value, form.responsible.value].some(x => !x.trim())) { alert('Completa los campos obligatorios.'); return; }
      if (new Set(granulometries.map(x => x.toLocaleLowerCase())).size !== granulometries.length || new Set(weights.map(x => x.toLocaleLowerCase())).size !== weights.length) { alert('Las granulometrías y los pesos no deben repetirse.'); return; }
      const design = {useGranulometry:form.useGranulometry.value === 'true', materialTypeOther:form.materialTypeOther.value.trim(), materialType:form.materialType.value, name:form.elements.name.value.trim(), brand:form.brand.value.trim(), origin:form.origin.value.trim(), responsible:form.responsible.value.trim(), latitude:DecimalInput.normalize(form.elements.latitude.value), longitude:DecimalInput.normalize(form.elements.longitude.value), altitude:DecimalInput.normalize(form.elements.altitude.value), granulometries, weights, control:form.control.checked};
      if (existing) {
        const rows = reconcileRows(existing, design);
        if (!rows) { toast('No se puede quitar una granulometría, peso o control que contiene registros. Elimina o cambia primero esas filas.', 'error', 7000); return; }
        await DB.updateFicha(existing.id, {...design, rows});
        toast('Diseño actualizado', 'success'); await detail(root, existing.id, context);
      } else {
        const item = await DB.createFicha({id:newId(), tipo:'close-chamber', ...design, rows:[]});
        navigate('close-chamber-detail', {id:item.id});
      }
    };
    const cancel = () => existing ? detail(root, existing.id, context) : list(root, context);
    bindBack(root, cancel); root.querySelector('[data-cancel]').onclick = cancel;
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }
  function reconcileRows(existing, design) {
    const oldCount = sampleGroups(existing).length, newCount = sampleGroups(design).length;
    if (existing.rows.some(r => (r.groupIndex < oldCount && r.groupIndex >= newCount && hasGran(design)) || (r.groupIndex === oldCount && existing.control && !design.control) || (existing.weights.indexOf(r.weight) >= design.weights.length))) return null;
    return existing.rows.map(r => ({...r, groupIndex: existing.control && r.groupIndex === oldCount ? newCount : !hasGran(design) ? 0 : r.groupIndex, weight: design.weights[existing.weights.indexOf(r.weight)] ?? r.weight}));
  }
  async function detail(root, id, {navigate, toast, confirm}) {
    const item = await DB.getFicha(id);
    if (!item || item.tipo !== 'close-chamber') { navigate('close-chamber'); return; }
    const groups = allGroups(item);
    const menu = `<details class="experiment-actions-menu"><summary aria-label="Abrir menú de acciones" title="Acciones"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg></summary><div class="experiment-actions-panel"><button type="button" data-edit>Editar diseño</button><button type="button" data-json>Respaldar experimento (JSON)</button></div></details>`;
    root.innerHTML = `<main class="experiment-screen">${header(item.name, menu)}<section class="experiment-content experiment-form chamber-content"><section class="experiment-summary chamber-summary"><span class="experiment-local-status">● Solo en este dispositivo · Sin sincronizar</span><h2>1. DISEÑO DEL EXPERIMENTO</h2><p><strong>Tipo:</strong> ${esc(material(item))} · <strong>Marca:</strong> ${esc(item.brand)}</p><p><strong>Origen:</strong> ${esc(item.origin)}</p><p><strong>Responsable:</strong> ${esc(item.responsible)}</p><p><strong>Ubicación:</strong> ${esc(item.latitude || '—')}, ${esc(item.longitude || '—')} · ${esc(item.altitude ?? '—')} m.s.n.m</p>${hasGran(item) ? `<p><strong>Granulometrías:</strong> ${esc(item.granulometries.join(', '))}</p>` : ''}<p><strong>Pesos:</strong> ${esc(item.weights.join(', '))}</p><p><strong>Tratamientos:</strong> ${sampleGroups(item).length * item.weights.length} · <strong>Control:</strong> ${item.control ? 'Sí' : 'No'}</p></section><p class="chamber-hint">Guarda cada fila después de ingresar o modificar sus datos. Amarillo: pendiente de completar o guardar. Verde: guardada con concentración calculada. Desliza las tablas para ver todas las columnas.</p>${groups.map((g,i) => `<section class="experiment-panel chamber-table-panel"><h2>2.${i+1}. ${i === sampleGroups(item).length ? 'GRUPO DE CONTROL' : hasGran(item) ? `GRANULOMETRÍA: ${esc(g)}` : 'TABLA GENERAL'}</h2><div class="chamber-table-scroll"><table class="chamber-table"><colgroup><col class="chamber-col-weight"><col class="chamber-col-type"><col class="chamber-col-code"><col class="chamber-col-date"><col class="chamber-col-time"><col class="chamber-col-voltage"><col class="chamber-col-date"><col class="chamber-col-time"><col class="chamber-col-voltage"><col class="chamber-col-result"><col class="chamber-col-result"><col class="chamber-col-actions"></colgroup><thead><tr><th>Peso</th><th>Electreto</th><th>Código</th><th>Fecha inicio</th><th>Hora inicio</th><th>Voltaje inicial [V]</th><th>Fecha fin</th><th>Hora fin</th><th>Voltaje final [V]</th><th>BG [µSv/h]</th><th>Concentración ± error [Bq/m³]</th><th>Acciones</th></tr></thead><tbody>${item.rows.filter(r => r.groupIndex === i).map(r => rowHtml(r,item.weights,item)).join('')}</tbody></table></div><button type="button" class="btn btn-ghost btn-sm" data-add="${i}">+ Agregar fila</button></section>`).join('')}${Evidence.render(item, await DB.getFotos(id))}<button class="btn btn-primary btn-full" data-export>Descargar CSV completo</button><button class="btn btn-primary btn-full" data-pdf>Descargar PDF completo</button><button type="button" class="btn ${item.isCompleted ? 'btn-ghost' : 'btn-success'} btn-full" data-completion>${item.isCompleted ? 'Marcar como parcial' : 'Marcar experimento como completado'}</button><section class="experiment-panel chamber-calculation-panel"><h2>5. CÁLCULO Y UNIDADES</h2>${RadonCalc.noteHtml()}</section></section></main>`;
    const flushEvidence = Evidence.bind(root,item,toast);
    const dirty = new Set();
    const requireSaved = () => { if (!dirty.size) return true; toast('Guarda la fila modificada antes de continuar', 'error', 4500); return false; };
    bindBack(root, async () => { if (requireSaved()) { await flushEvidence(); navigate('close-chamber'); } });
    root.querySelector('[data-export]').onclick = async () => { if (requireSaved()) { await flushEvidence(); exportCsv(item); } };
    root.querySelector('[data-pdf]').onclick = async () => { if (requireSaved()) { await flushEvidence(); await previewPdf(item, toast); } };
    root.querySelector('[data-completion]').onclick = async () => { if (!requireSaved()) return; await flushEvidence(); await DB.updateFicha(id, {isCompleted: !item.isCompleted}); toast(item.isCompleted ? 'Experimento marcado como parcial' : 'Experimento completado', 'success'); await detail(root, id, {navigate, toast, confirm}); };
    root.querySelector('[data-edit]').onclick = async () => { if (requireSaved()) { await flushEvidence(); create(root, {navigate, toast, confirm}, item); } };
    root.querySelector('[data-json]').onclick = async () => { if (!requireSaved()) return; await flushEvidence(); await exportJson(item); root.querySelector('.experiment-actions-menu').open = false; toast('Respaldo JSON generado', 'success'); };
    root.querySelectorAll('[data-add]').forEach(b => b.onclick = async () => { if (!requireSaved()) return; await flushEvidence(); item.rows.push({id:newId(),groupIndex:Number(b.dataset.add),weight:item.weights[0],electretType:'',code:'',startDate:'',startTime:'',initialVoltage:'',endDate:'',endTime:'',finalVoltage:'',backgroundGamma:''}); await DB.updateFicha(id,{rows:item.rows}); await detail(root,id,{navigate,toast,confirm}); });
    root.querySelectorAll('[data-row]').forEach(tr => {
      const row = item.rows.find(r => r.id === tr.dataset.row);
      const read = () => Object.fromEntries([...tr.querySelectorAll('[data-field]')].map(el => [el.dataset.field, el.value.trim()]));
      const updateRowValidity = () => {
        const values = read(); const type = RadonCalc.canonicalType(values.electretType); const bounds = type === 'SST' ? [2,7] : type === 'SLT' ? [30,120] : null;
        const start = values.startDate && values.startTime ? new Date(`${values.startDate}T${values.startTime}`) : null;
        const endDate = tr.querySelector('[data-field="endDate"]');
        endDate.min = '';
        endDate.max = '';
        if (start && Number.isFinite(start.getTime()) && bounds) { const min = new Date(start); min.setDate(min.getDate() + Math.ceil(bounds[0])); endDate.min = dateInputValue(min); const max = new Date(start); max.setDate(max.getDate() + Math.floor(bounds[1])); endDate.max = dateInputValue(max); }
        const days = RadonCalc.durationDays(values.startDate,values.startTime,values.endDate,values.endTime);
        const invalid = Boolean(values.endDate && values.endTime && bounds && (days === null || days < bounds[0] || days > bounds[1]));
        endDate.setCustomValidity(invalid ? `La duración debe ser ${bounds?.[0]}–${bounds?.[1]} días` : '');
      };
      tr.addEventListener('input', () => { dirty.add(row.id); tr.classList.remove('is-saved', 'is-pending'); tr.classList.add('is-editing'); updateRowValidity(); const value = calculate({...row,...read()},item); tr.querySelector('[data-result]').textContent = value ? `${value.concentration.toFixed(3)} ± ${value.absoluteError.toFixed(3)}` : '—'; });
      tr.addEventListener('change', () => { dirty.add(row.id); tr.classList.remove('is-saved', 'is-pending'); tr.classList.add('is-editing'); updateRowValidity(); });
      tr.querySelector('[data-row-edit]').onclick = () => {
        // Editing only unlocks the existing values; it does not reset readings.
        tr.querySelectorAll('[data-field]').forEach(field => { field.disabled = false; });
        tr.classList.remove('is-saved', 'is-pending'); tr.classList.add('is-editing');
        dirty.add(row.id); tr.querySelector('[data-field=code]').focus({preventScroll:true});
      };
      tr.querySelector('[data-save]').onclick = async () => {
        const values = read(); const code = values.code.toLocaleLowerCase();
        const required = {weight:'peso', electretType:'electreto', code:'código', startDate:'fecha inicio', startTime:'hora inicio', initialVoltage:'voltaje inicial', endDate:'fecha fin'};
        const missing = Object.entries(required).filter(([key]) => !values[key]).map(([,label]) => label);
        if (missing.length) { toast(`Falta completar: ${missing.join(', ')}.`, 'error', 7000); return; }
        if (!['SST','SLT'].includes(values.electretType)) { toast('Selecciona un electreto SST o SLT', 'error'); return; }
        const duration = RadonCalc.durationDays(values.startDate,values.startTime,values.endDate,values.endTime);
        const bounds = values.electretType === 'SST' ? [2,7] : [30,120];
        // Without a final time, validate the planned date by calendar days.
        const plannedDays = (new Date(`${values.endDate}T00:00:00Z`) - new Date(`${values.startDate}T00:00:00Z`)) / 86400000;
        if (values.endTime ? (duration === null || duration < bounds[0] || duration > bounds[1]) : (!Number.isFinite(plannedDays) || plannedDays < bounds[0] || plannedDays > bounds[1])) { toast(`La duración debe estar entre ${bounds[0]} y ${bounds[1]} días para ${values.electretType}`, 'error', 4500); return; }
        if ([values.initialVoltage,values.finalVoltage].some(v => v !== '' && (!Number.isFinite(RadonCalc.parseDecimal(v)) || RadonCalc.parseDecimal(v) < 0))) { toast('Ingresa voltajes válidos y no negativos', 'error'); return; }
        if (RadonCalc.parseDecimal(values.initialVoltage) <= 0 || (values.finalVoltage !== '' && RadonCalc.parseDecimal(values.finalVoltage) >= RadonCalc.parseDecimal(values.initialVoltage))) { toast('El voltaje inicial debe ser positivo y el final debe ser menor', 'error', 4500); return; }
        if (values.backgroundGamma !== '' && (!Number.isFinite(RadonCalc.parseDecimal(values.backgroundGamma)) || RadonCalc.parseDecimal(values.backgroundGamma) < 0)) { toast('El fondo gamma debe ser un número igual o mayor que cero', 'error'); return; }
        if (String(item.altitude ?? '').trim() === '' || !Number.isFinite(Number(item.altitude))) { toast('Registra la altura del experimento antes de guardar mediciones', 'error'); return; }
        const all = (await DB.getAllFichas()).filter(x => x.tipo === 'close-chamber');
        if (all.some(x => x.rows.some(r => !(x.id === item.id && r.id === row.id) && r.code.trim().toLocaleLowerCase() === code))) { toast('Ese código de electreto ya existe', 'error', 4500); return; }
        const result = calculate(values,item);
        Object.assign(row,values); await DB.updateFicha(id,{rows:item.rows}); dirty.delete(row.id);
        tr.classList.remove('is-editing', 'is-saved', 'is-pending');
        tr.classList.add(result ? 'is-saved' : 'is-pending');
        tr.querySelectorAll('[data-field]').forEach(field => { field.disabled = true; });
        tr.querySelector('[data-result]').textContent = result ? `${result.concentration.toFixed(3)} ± ${result.absoluteError.toFixed(3)}` : '—';
        toast(result ? 'Fila guardada' : 'Fila guardada como pendiente', result ? 'success' : 'warning');
      };
      tr.querySelector('[data-delete]').onclick = async () => { if ([...dirty].some(key => key !== row.id)) { toast('Guarda las otras filas modificadas antes de continuar', 'error'); return; } if (!await confirm('Eliminar fila','¿Eliminar este registro de electreto?')) return; item.rows = item.rows.filter(r => r.id !== row.id); await DB.updateFicha(id,{rows:item.rows}); await detail(root,id,{navigate,toast,confirm}); };
    });
  }
  function rowHtml(r,weights,item) {
    const locked = Boolean(r.code);
    const input = (field,type='text',extra='') => {
      const numeric = type === 'number';
      // Native number inputs discard stored comma decimals before DecimalInput
      // can bind. Render decimal text fields from the start to preserve readings.
      const value = numeric ? DecimalInput.normalize(r[field]) : r[field];
      return `<input data-field="${field}" type="${numeric ? 'text' : type}" ${numeric ? 'data-decimal inputmode="decimal"' : ''} value="${esc(value)}" ${extra} ${locked ? 'disabled' : ''} aria-label="${field}">`;
    };
    const value = calculate(r,item);
    return `<tr data-row="${esc(r.id)}" class="${locked ? (value ? 'is-saved' : 'is-pending') : 'is-editing'}"><td><select data-field="weight" ${locked ? 'disabled' : ''}>${options(weights,r.weight)}</select></td><td><select data-field="electretType" ${locked ? 'disabled' : ''}><option value="">Seleccionar</option>${options(['SST', 'SLT'], RadonCalc.canonicalType(r.electretType || ''))}</select></td><td>${input('code')}</td><td>${input('startDate','date')}</td><td>${input('startTime','time')}</td><td>${input('initialVoltage','number','min="0" step="any"')}</td><td>${input('endDate','date')}</td><td>${input('endTime','time')}</td><td>${input('finalVoltage','number','min="0" step="any"')}</td><td>${input('backgroundGamma','number','min="0" step="any"')}</td><td data-result>${value ? `${value.concentration.toFixed(3)} ± ${value.absoluteError.toFixed(3)}` : '—'}</td><td><div class="chamber-row-actions"><button type="button" class="chamber-row-action chamber-edit" data-row-edit aria-label="Editar fila" title="Editar fila"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l4-1 11-11-3-3L5 16zM14 7l3 3"/></svg></button><button type="button" class="chamber-row-action chamber-save" data-save aria-label="Guardar fila" title="Guardar fila"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 3h13l3 3v15H4zM7 3v7h9V3M8 21v-7h8v7"/></svg></button><button type="button" class="chamber-row-action chamber-delete" data-delete aria-label="Eliminar fila" title="Eliminar fila"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 10v7M14 10v7"/></svg></button></div></td></tr>`;
  }
  async function exportPdf(item) {
    const {jsPDF} = window.jspdf;
    const doc = new jsPDF({orientation:'landscape', unit:'mm', format:'a4'});
    doc.setFont('helvetica', 'bold'); doc.setFontSize(17); doc.text('Close Chamber - Diseño del experimento', 14, 16);
    doc.autoTable({startY:22, body:[
      ['Tipo de material', material(item), 'Nombre', item.name],
      ['Marca', item.brand, 'Origen', item.origin || 'No especificado'],
      ['Responsable', item.responsible, 'Tratamientos', String(sampleGroups(item).length * item.weights.length)],
      ['Latitud',item.latitude || '—','Longitud',item.longitude || '—'],
      ['Altura [m.s.n.m]',item.altitude ?? '—','Estado',item.isCompleted ? 'Completado' : 'Parcial'],
      ...(hasGran(item) ? [['Granulometrías', item.granulometries.join(', '), 'Pesos', item.weights.join(', ')]] : [['Pesos', item.weights.join(', '), '', '']]),
      ['Grupo de control', item.control ? 'Sí' : 'No', 'Control', item.control ? 'Sí' : 'No'],
    ], theme:'grid', styles:{font:'helvetica', fontSize:9, cellPadding:2.5, overflow:'linebreak'}, columnStyles:{0:{fontStyle:'bold'},2:{fontStyle:'bold'}}, margin:{left:14,right:14}});
    const groups = allGroups(item);
    const rows = groups.flatMap((group, index) => item.rows.filter(row => row.groupIndex === index).map(row => {
      const value = calculate(row,item);
      return [...(hasGran(item) ? [group] : item.control ? [index === sampleGroups(item).length ? 'Control' : 'Muestra'] : []),row.weight,RadonCalc.canonicalType(row.electretType) || '',row.code,row.startDate,row.startTime,row.initialVoltage,row.endDate,row.endTime,row.finalVoltage,row.backgroundGamma || '',value?.T.toFixed(3) || '',value?.CF.toFixed(6) || '',value?.BG_nano.toFixed(3) || '',value?.G.toFixed(3) || '',value?.G_background.toFixed(3) || '',value?.ElevCF.toFixed(6) || '',value?.E1.toFixed(3) || '',value?.E2.toFixed(3) || '',value?.E3.toFixed(3) || '',value?.totalError.toFixed(3) || '',value?.concentration.toFixed(3) || '',value ? `± ${value.absoluteError.toFixed(3)}` : ''];
    }));
    doc.autoTable({startY:(doc.lastAutoTable?.finalY || 50)+8, head:[[...(hasGran(item) ? ['Granulometría'] : item.control ? ['Grupo'] : []),'Peso','Electreto','Código','Inicio','Hora','Vi [V]','Fin','Hora','Vf [V]','BG [µSv/h]','T [días]','CF','BG [nGy/h]','G','BG corr.','ElevCF','E1 [%]','E2 [%]','E3 [%]','Error total [%]','Concentración [Bq/m³]','± Error abs. [Bq/m³]']], body:rows, theme:'grid', styles:{font:'helvetica',fontSize:6,cellPadding:1.4,overflow:'linebreak'}, headStyles:{fillColor:[39,104,151],textColor:[255,255,255]}, alternateRowStyles:{fillColor:[242,246,250]}, margin:{left:14,right:14}});
    await Evidence.appendPdf(doc,item);
    const filename = `Close_Chamber_${item.name.trim().replace(/[\\/:*?"<>|\s]+/g, '_')}.pdf`;
    return { blob: doc.output('blob'), filename };
  }
  async function previewPdf(item, toast) {
    if (!item) return;
    try {
      const {blob, filename} = await exportPdf(item);
      PDFPreview.show(blob, filename, toast);
      toast('PDF listo para revisar', 'success');
    } catch (error) {
      console.error(error);
      toast('No se pudo generar el PDF', 'error');
    }
  }
  async function exportJson(item) { return Evidence.exportJson(item); }
  function exportCsv(input) {
    const items = Array.isArray(input) ? input : [input];
    const cell = v => { let s = String(v ?? ''); if (/^[=+@\t\r]/.test(s) || /^-(?!\d)/.test(s)) s = "'" + s; return `"${s.replace(/"/g,'""')}"`; };
    const includeGran = items.some(hasGran);
    const rows = [['Tipo de material','Nombre','Marca','Origen','Responsable','Latitud','Longitud','h altura [m.s.n.m]',...(includeGran ? ['Granulometría'] : []),'Peso','Electreto','Código','Fecha inicio','Hora inicio','Voltaje inicial [V]','Fecha fin','Hora fin','Voltaje final [V]','BG [µSv/h]','T [días]','CF calculado','BG [nGy/h]','G','BG corregido [Bq/m³]','ElevCF','E1 [%]','E2 [%]','E3 [%]','Error total [%]','Concentración [Bq/m³]','± Error absoluto [Bq/m³]','Observaciones','Grupo de control']];
    items.forEach(item => allGroups(item).forEach((g,i) => item.rows.filter(r => r.groupIndex === i).forEach(r => { const v=calculate(r,item); rows.push([material(item),item.name,item.brand,item.origin,item.responsible,item.latitude,item.longitude,item.altitude,...(includeGran ? [hasGran(item) ? g : ''] : []),r.weight,RadonCalc.canonicalType(r.electretType) || '',r.code,r.startDate,r.startTime,r.initialVoltage,r.endDate,r.endTime,r.finalVoltage,r.backgroundGamma || '',v?.T.toFixed(3) || '',v?.CF.toFixed(6) || '',v?.BG_nano.toFixed(3) || '',v?.G.toFixed(3) || '',v?.G_background.toFixed(3) || '',v?.ElevCF.toFixed(6) || '',v?.E1.toFixed(3) || '',v?.E2.toFixed(3) || '',v?.E3.toFixed(3) || '',v?.totalError.toFixed(3) || '',v ? {decimalText:v.concentration.toFixed(3)} : '',v ? {decimalText:v.absoluteError.toFixed(3)} : '',item.observaciones || '', i === sampleGroups(item).length ? 'Sí' : 'No']); })));
    // A tab within a quoted field makes common spreadsheet importers preserve the decimal as text; CSV has no cell type.
    const serialize = v => v && typeof v === 'object' && v.decimalText ? `"\t${v.decimalText}"` : cell(v);
    const url = URL.createObjectURL(new Blob(['\ufeff'+rows.map(row => row.map(serialize).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
    const a = document.createElement('a'); a.href=url; const now = new Date(); const date = [now.getFullYear(), String(now.getMonth()+1).padStart(2,'0'), String(now.getDate()).padStart(2,'0')].join('-'); const name = items.length === 1 && !Array.isArray(input) ? items[0].name.trim().replace(/[\\/:*?"<>|\s]+/g, '_') : 'Todos'; a.download=`Close_Chamber_${name}_${date}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(url),1000);
  }

  return {list, detail};
})();
